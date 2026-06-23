import { partIColFromSpiritTypeRecord } from './ttbPartIColumnFromSpiritType.js'

export function toNumber (value) {
  const parsed = typeof value === 'number' ? value : parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function proofFromObserved (record) {
  const pf = toNumber(record.observedPFABV)
  if (pf <= 0) return 0
  return record.observedPFABVUnit === 'ABV' ? pf * 2 : pf
}

/**
 * Proof gallons attributed to hearts for TTB Part I line 14.
 * Order: pgHearts → totalYield×proof → observedVolume (tank gauge)×proof → legacy numeric fields.
 * New Distillation often leaves totalYield as fermenter sum only; hearts are in observedVolume + PF.
 */
export function getHeartsProofGallons (record) {
  const fromHearts = toNumber(record.pgHearts)
  if (Number.isFinite(fromHearts) && fromHearts > 0) return fromHearts

  const proof = proofFromObserved(record)

  const yield_ = toNumber(record.totalYield)
  if (yield_ > 0 && proof > 0) {
    return yield_ * (proof / 100)
  }

  let volGal = toNumber(record.observedVolume)
  if (volGal > 0) {
    const unit = String(record.observedVolumeUnit || 'Gal').toUpperCase()
    if (unit === 'L') volGal /= 3.78541
    if (proof > 0) return volGal * (proof / 100)
  }

  for (const key of ['totalPG', 'proofGallons', 'heartsPG', 'outputProofGallons', 'pg']) {
    const v = toNumber(record[key])
    if (v > 0) return v
  }

  return 0
}

export function getRollupAccount (record) {
  const acct = (record.heartsAccount || record.account || '').toLowerCase()
  if (acct.includes('storage')) return 'storage'
  if (acct.includes('processing')) return 'processing'
  return 'production'
}

export function spiritTypeTextForRecord (record) {
  return `${record.internalSpiritTypeName || ''} ${record.internalSpiritType || ''} ${record.distillateType || ''} ${record.destinationTankName || ''} ${record.lotName || ''}`.toLowerCase()
}

export function matchWord (text, word) {
  return new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)
}

/**
 * TTB 5110.40 Part I data column (B–L) for one distillation run.
 * @param {object} record
 * @param {{ byId: Map<string, string>, byNameLower: Map<string, string> }} spiritTypeReportingLookup
 */
export function computePartIColumn (record, spiritTypeReportingLookup) {
  const st = spiritTypeTextForRecord(record)
  const m = (w) => matchWord(st, w)

  // Settings (internal_spirit_types.reportingColumn) wins over name heuristics so a product named
  // "Costa Gin" mapped to Vodka is not forced to column G by the substring "gin".
  const fromSettings = partIColFromSpiritTypeRecord(record, spiritTypeReportingLookup)
  if (fromSettings) return fromSettings

  if (m('brandy')) return 'D'
  if (m('rum')) return 'F'
  if (m('gin')) return 'G'

  if (m('vodka')) return 'H'
  if (/\bgns\b/i.test(st) || /\bngs\b/i.test(st) || /\bneutral\s+grain\b/i.test(st) || /\bgrain\s+neutral\b/i.test(st)) {
    return 'H'
  }
  if (/\bneutral\s+spirit\b/i.test(st) && !/\bgrape\b/i.test(st)) return 'H'
  if (matchWord(st, 'neutral') && !/\bgrape\b/i.test(st) && !m('brandy')) return 'H'

  if (m('bourbon') || m('rye') || m('wheat') || m('malt') || m('whiskey') || m('whisky')) return 'B'
  if (
    m('corn') &&
    !m('bourbon') &&
    !st.includes('neutral') &&
    !m('vodka') &&
    !/\bgns\b/i.test(st) &&
    !/\bngs\b/i.test(st) &&
    !/\bneutral\s+grain\b/i.test(st) &&
    !/\bgrain\s+neutral\b/i.test(st)
  ) {
    return 'B'
  }

  if (/\b190\b/.test(st) || /\boverproof\b/i.test(st)) return 'I'
  if (/\bethyl\s+alcohol\b/i.test(st)) return 'I'
  return 'K'
}
