import { useState } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import ReportingMonthPicker from '../../components/ReportingMonthPicker'
import { isRecordInReportingMonth } from '../../utils/reportExport'
import { dedupeDistillationRunsForReport } from '../../utils/dedupeDistillationRuns'
import { downloadTTBProductionReport } from '../../utils/generateTTBProductionReport'
import { buildSpiritTypeReportingLookup } from '../../utils/ttbPartIColumnFromSpiritType'
import {
  computePartIColumn,
  getHeartsProofGallons,
  getRollupAccount,
  matchWord,
  spiritTypeTextForRecord,
  toNumber
} from '../../utils/ttbDistillationRollup'
import { buildTtbHeaderFromDsp, pickPrimaryDsp } from '../../utils/dspReportHeader'
import { getDspProfileLocal } from '../../utils/dspLocalProfile'

function TTBProductionReports() {
  const userId = useUserId()
  const [reportingMonth, setReportingMonth] = useState(() => {
    // Default to current month in YYYY-MM format
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!reportingMonth) {
      setSubmitError('Select a reporting month before submitting.')
      setSubmitSuccess('')
      return
    }

    if (!userId) {
      setSubmitError('You must be signed in to generate a production report.')
      setSubmitSuccess('')
      return
    }

    try {
      setIsSubmitting(true)
      setSubmitError('')
      setSubmitSuccess('')

      const timestamp = new Date().toISOString()

      const logScanError = (table) => (err) => {
        console.error(`[ProductionReport] scan "${table}" failed:`, err.message || err)
        return []
      }

      const [fermentationLogs, fermentationCooks, distillationRuns, internalSpiritTypes] = await Promise.all([
        dynamoDBService.scanTable('fermentation_logs', userId).catch(logScanError('fermentation_logs')),
        dynamoDBService.scanTable('fermentation_cooks', userId).catch(logScanError('fermentation_cooks')),
        dynamoDBService.scanTable('distillation_runs', userId).catch(logScanError('distillation_runs')),
        dynamoDBService.scanTable('internal_spirit_types', userId).catch(logScanError('internal_spirit_types'))
      ])
      const dsps = await dynamoDBService.scanTable('dsps', userId).catch(logScanError('dsps'))
      const dsp = pickPrimaryDsp(dsps) || getDspProfileLocal(userId)
      const spiritTypeReportingLookup = buildSpiritTypeReportingLookup(internalSpiritTypes)

      console.log('[ProductionReport] reportingMonth:', reportingMonth, 'userId:', userId)

      const sumBy = (records, accessor) => records.reduce((total, record) => total + toNumber(accessor(record)), 0)
      const includesAny = (value, terms) => {
        const text = String(value || '').toLowerCase()
        return terms.some((term) => text.includes(term))
      }

      const allFermentationRecords = [...fermentationLogs, ...fermentationCooks]
        .filter((record) => isRecordInReportingMonth(record, reportingMonth, ['timestamp', 'createdAt', 'strippedDate']))
      const distillationInMonth = distillationRuns.filter((record) =>
        isRecordInReportingMonth(record, reportingMonth, ['timestamp', 'createdAt', 'date'])
      )
      const distillationCountBeforeDedupe = distillationInMonth.length
      const allDistillationRecords = dedupeDistillationRunsForReport(distillationInMonth, getHeartsProofGallons)
      const distillationDeduped = distillationCountBeforeDedupe - allDistillationRecords.length

      console.log('[ProductionReport] Raw counts — fermentationLogs:', fermentationLogs.length,
        'fermentationCooks:', fermentationCooks.length,
        'distillationRuns:', distillationRuns.length)
      console.log('[ProductionReport] After month filter — fermentation:', allFermentationRecords.length,
        'distillation:', distillationCountBeforeDedupe)
      if (distillationDeduped > 0) {
        console.log(`[ProductionReport] After dedupe — distillation: ${allDistillationRecords.length} (${distillationDeduped} duplicate row(s) removed)`)
      }
      if (distillationRuns.length > 0 && distillationCountBeforeDedupe === 0) {
        console.log('[ProductionReport] Date filter excluded all distillation records. Sample dates from first 3:',
          distillationRuns.slice(0, 3).map((r) => ({
            timestamp: r.timestamp, createdAt: r.createdAt, date: r.date
          })))
      }
      if (fermentationCooks.length > 0 && allFermentationRecords.length === 0) {
        console.log('[ProductionReport] Date filter excluded all fermentation cooks. Sample dates from first 3:',
          fermentationCooks.slice(0, 3).map((r) => ({
            timestamp: r.timestamp, createdAt: r.createdAt, strippedDate: r.strippedDate
          })))
      }
      allDistillationRecords.forEach((r, i) => {
        console.log(`[ProductionReport] Distillation record ${i}:`, {
          pgHearts: r.pgHearts, totalYield: r.totalYield,
          account: r.account, heartsAccount: r.heartsAccount,
          internalSpiritTypeName: r.internalSpiritTypeName,
          internalSpiritType: r.internalSpiritType,
          resolvedAccount: getRollupAccount(r),
          calculatedPG: getHeartsProofGallons(r)
        })
      })

      const producedTotal = sumBy(allDistillationRecords, getHeartsProofGallons)
      const enteredProcessing = sumBy(
        allDistillationRecords.filter((r) => getRollupAccount(r) === 'processing'),
        getHeartsProofGallons
      )
      const enteredStorage = sumBy(
        allDistillationRecords.filter((r) => getRollupAccount(r) === 'storage'),
        getHeartsProofGallons
      )
      const enteredTransferInBond = sumBy(
        allDistillationRecords.filter((r) => getRollupAccount(r) === 'production'),
        getHeartsProofGallons
      )
      const receivedForRedistillation = sumBy(allDistillationRecords, (r) => r.pgLowWines) +
        sumBy(allDistillationRecords, (r) => r.pgFeints)

      const materialTotals = {}
      allFermentationRecords.forEach((record) => {
        const rawMats = record.rawMaterials || []
        rawMats.forEach((mat) => {
          const name = (mat.material || mat.name || '').toLowerCase()
          const qty = toNumber(mat.unitsConsumed || mat.quantity || mat.pounds || 0)
          if (name && qty > 0) {
            materialTotals[name] = (materialTotals[name] || 0) + qty
          }
        })
      })
      console.log('[ProductionReport] Material totals from rawMaterials:', materialTotals)

      const findMaterialTotal = (keywords) => {
        let total = 0
        for (const [name, qty] of Object.entries(materialTotals)) {
          if (keywords.some((kw) => name.includes(kw))) total += qty
        }
        return total
      }

      /**
       * Labels often used for vodka / vodka feedstock without the word "vodka".
       * Excludes neutral grape spirits (brandy column elsewhere).
       */
      const isGrainNeutralOrVodkaLabel = (st) =>
        matchWord(st, 'vodka') ||
        /\bgns\b/i.test(st) ||
        /\bngs\b/i.test(st) ||
        /\bneutral\s+grain\b/i.test(st) ||
        /\bgrain\s+neutral\b/i.test(st) ||
        (/\bneutral\s+spirit\b/i.test(st) && !/\bgrape\b/i.test(st)) ||
        (matchWord(st, 'neutral') && !/\bgrape\b/i.test(st) && !matchWord(st, 'brandy'))
      const whiskyTotals = {
        bourbon: sumBy(allDistillationRecords.filter((r) => matchWord(spiritTypeTextForRecord(r), 'bourbon')), getHeartsProofGallons),
        corn: sumBy(
          allDistillationRecords.filter((r) => {
            const st = spiritTypeTextForRecord(r)
            return matchWord(st, 'corn') && !matchWord(st, 'bourbon')
          }),
          getHeartsProofGallons
        ),
        rye: sumBy(allDistillationRecords.filter((r) => matchWord(spiritTypeTextForRecord(r), 'rye')), getHeartsProofGallons),
        light: sumBy(allDistillationRecords.filter((r) => matchWord(spiritTypeTextForRecord(r), 'light')), getHeartsProofGallons)
      }

      const brandyTotals = {
        grapeBrandy: sumBy(
          allDistillationRecords.filter((r) => /\bgrape\s+brandy\b/i.test(spiritTypeTextForRecord(r))),
          getHeartsProofGallons
        ),
        otherBrandy: sumBy(
          allDistillationRecords.filter((r) => {
            const st = spiritTypeTextForRecord(r)
            return matchWord(st, 'brandy') && !/\bgrape\s+brandy\b/i.test(st)
          }),
          getHeartsProofGallons
        ),
        neutralGrapeBrandy: sumBy(allDistillationRecords.filter((r) => /\bneutral\s+grape\b/i.test(spiritTypeTextForRecord(r))), getHeartsProofGallons),
        otherNeutralBrandy: sumBy(
          allDistillationRecords.filter((r) => {
            const st = spiritTypeTextForRecord(r)
            return /\bneutral\s+brandy\b/i.test(st) && !/\bgrape\b/i.test(st)
          }),
          getHeartsProofGallons
        )
      }

      const monthLabel = formatMonthDisplay(reportingMonth)
      const ttbHeader = buildTtbHeaderFromDsp(dsp, reportingMonth)

      const partI = {}
      allDistillationRecords.forEach((r) => {
        const col = computePartIColumn(r, spiritTypeReportingLookup)
        const pg = getHeartsProofGallons(r)
        const acct = getRollupAccount(r)

        partI[`14${col}`] = (partI[`14${col}`] || 0) + pg
        partI['14L'] = (partI['14L'] || 0) + pg

        if (acct === 'processing') {
          partI[`9${col}`] = (partI[`9${col}`] || 0) + pg
          partI['9L'] = (partI['9L'] || 0) + pg
        } else if (acct === 'production') {
          partI[`10${col}`] = (partI[`10${col}`] || 0) + pg
          partI['10L'] = (partI['10L'] || 0) + pg
        } else {
          partI[`11${col}`] = (partI[`11${col}`] || 0) + pg
          partI['11L'] = (partI['11L'] || 0) + pg
        }
      })

      if (receivedForRedistillation) { partI['15L'] = receivedForRedistillation }

      // Do not copy line 14 into line 17: on 5110.40 those rows are different fields;
      // mirroring 14→17 doubled apparent gallons (e.g. gin 19.23 shown as 38.46).

      const cornPounds = findMaterialTotal(['corn'])
      const ryePounds = findMaterialTotal(['rye'])
      const maltPounds = findMaterialTotal(['malt'])
      const wheatPounds = findMaterialTotal(['wheat'])
      const sorghumPounds = findMaterialTotal(['sorghum'])
      const barleyPounds = findMaterialTotal(['barley'])
      const grapePounds = findMaterialTotal(['grape'])
      const molassesPounds = findMaterialTotal(['molasses'])
      const canePounds = findMaterialTotal(['cane', 'sugar'])
      const agavePounds = findMaterialTotal(['agave'])

      const materials = {}
      if (cornPounds) materials['1B'] = cornPounds
      if (ryePounds) materials['2B'] = ryePounds
      if (maltPounds) materials['3B'] = maltPounds
      if (wheatPounds) materials['4B'] = wheatPounds
      if (sorghumPounds) materials['5B'] = sorghumPounds
      if (barleyPounds) materials['6B'] = barleyPounds
      if (grapePounds) materials['9B'] = grapePounds
      if (molassesPounds) materials['15B'] = molassesPounds
      if (canePounds) materials['16B'] = canePounds
      if (agavePounds) materials['17B'] = agavePounds

      const isGrainSpiritPg = (r) => {
        const st = spiritTypeTextForRecord(r)
        const m = (w) => matchWord(st, w)
        return (
          m('bourbon') ||
          m('rye') ||
          (m('corn') &&
            !m('bourbon') &&
            !st.includes('neutral') &&
            !m('vodka') &&
            !/\bgns\b/i.test(st) &&
            !/\bneutral\s+grain\b/i.test(st) &&
            !/\bgrain\s+neutral\b/i.test(st)) ||
          m('wheat') ||
          m('malt') ||
          m('whisky') ||
          m('whiskey') ||
          isGrainNeutralOrVodkaLabel(st) ||
          m('gin')
        )
      }
      const grainPG = sumBy(allDistillationRecords.filter(isGrainSpiritPg), getHeartsProofGallons)
      const fruitPG = sumBy(
        allDistillationRecords.filter((r) => includesAny(spiritTypeTextForRecord(r), ['brandy', 'fruit'])),
        getHeartsProofGallons
      )
      const molassesPG = sumBy(
        allDistillationRecords.filter((r) => includesAny(spiritTypeTextForRecord(r), ['rum', 'molasses', 'cane'])),
        getHeartsProofGallons
      )

      console.log('[ProductionReport] Produced PG totals:', {
        producedTotal, enteredStorage, enteredProcessing, enteredTransferInBond,
        grainPG, whiskyTotals, brandyTotals
      })

      const reportData = {
        reportingMonth: ttbHeader.reportingMonth,
        proprietor: ttbHeader.proprietor,
        ein: ttbHeader.ein,
        plantNumber: ttbHeader.plantNumber,
        location: ttbHeader.location,
        partI,
        partII: {
          '1B': grainPG || undefined,
          '2B': fruitPG || undefined,
          '3B': molassesPG || undefined,
          '7B': receivedForRedistillation || undefined
        },
        partIII: {
          '1B': whiskyTotals.bourbon || undefined,
          '1D': whiskyTotals.bourbon || undefined,
          '2B': whiskyTotals.corn || undefined,
          '2D': whiskyTotals.corn || undefined,
          '3B': whiskyTotals.rye || undefined,
          '3D': whiskyTotals.rye || undefined,
          '4B': whiskyTotals.light || undefined,
          '4D': whiskyTotals.light || undefined
        },
        partIV: {
          '1B': brandyTotals.grapeBrandy || undefined,
          '2B': brandyTotals.otherBrandy || undefined,
          '3B': brandyTotals.neutralGrapeBrandy || undefined,
          '4B': brandyTotals.otherNeutralBrandy || undefined
        },
        partV: {},
        materials,
        date: new Date().toLocaleDateString('en-US'),
        proprietorSignature: ttbHeader.proprietor
      }

      await downloadTTBProductionReport(reportData, `production-report-${reportingMonth}.pdf`)

      const fermCount = allFermentationRecords.length
      const distCount = allDistillationRecords.length
      const sourceRowCount = fermCount + distCount
      const totalRawCount = fermentationLogs.length + fermentationCooks.length + distillationRuns.length
      const reportId = `production-report-${reportingMonth}-${Date.now()}`

      await dynamoDBService.putItem(
        'production_reports',
        {
          id: reportId,
          reportMonth: reportingMonth,
          reportType: 'production',
          status: 'generated',
          generatedAt: timestamp
        },
        userId
      )

      const distillationBreakdown = () => {
        if (distCount === 0) return ''
        const parts = allDistillationRecords.map((r, i) => {
          const pg = getHeartsProofGallons(r)
          const name = [r.internalSpiritTypeName, r.internalSpiritType].filter(Boolean).join(' / ') || 'Spirit'
          const num = r.distillationNumber ? `#${r.distillationNumber}` : `run ${i + 1}`
          return `${num} ${name}: ${pg.toFixed(2)} PG`
        })
        const text = parts.join('; ')
        return text.length > 320 ? `${text.slice(0, 317)}…` : text
      }

      let statusMsg = `Production report PDF downloaded for ${monthLabel}.`
      if (sourceRowCount > 0) {
        statusMsg += ` Matched ${fermCount} fermentation row(s) and ${distCount} distillation run(s).`
        if (distCount > 0) {
          statusMsg += ` Distillation total: ${producedTotal.toFixed(2)} PG (sum of all runs in this month). ${distillationBreakdown()}`
        }
        if (distillationDeduped > 0) {
          statusMsg += ` Removed ${distillationDeduped} duplicate distillation row(s) (same run #, spirit, account, PG to 0.01; lot ignored; newest timestamp kept).`
        }
      } else if (totalRawCount === 0) {
        statusMsg += ` WARNING: No fermentation or distillation records found in the database at all. Check that data exists in fermentation_cooks and distillation_runs tables.`
      } else {
        statusMsg += ` WARNING: Found ${totalRawCount} total records but 0 matched ${monthLabel}. Records may be from a different month.`
      }
      setSubmitSuccess(statusMsg)
    } catch (error) {
      console.error('Failed to save production report request:', error)
      setSubmitError(error.message || 'Could not generate production report PDF. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatMonthDisplay = (monthValue) => {
    if (!monthValue) return ''
    const [year, month] = monthValue.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1, 1)
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Logs and Reports
          </span>
        </div>
        <h1 className="text-title text-txt-primary">
          Production Report: Select Report Period
        </h1>
      </div>

      {/* Form Section */}
      <div className="flex-1">
        <form onSubmit={handleSubmit} className="max-w-xl">
          <div className="mb-8">
            <p
              id="reporting-month-label"
              className="block text-sm font-semibold text-txt-secondary mb-4"
            >
              Reporting month
            </p>
            <ReportingMonthPicker
              labelledBy="reporting-month-label"
              value={reportingMonth}
              onChange={setReportingMonth}
              disabled={isSubmitting}
              min="2000-01"
              max="2100-12"
            />
          </div>

          {(submitError || submitSuccess) && (
            <div className="mb-6">
              {submitError && (
                <p className="text-sm text-red-400">{submitError}</p>
              )}
              {submitSuccess && (
                <p className="text-sm text-emerald-400">{submitSuccess}</p>
              )}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-accent-gold text-txt-primary rounded-card hover:bg-accent-gold-light transition-colors duration-150 font-semibold"
            >
              {isSubmitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TTBProductionReports
