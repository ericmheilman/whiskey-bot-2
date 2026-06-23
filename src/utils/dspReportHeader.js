/**
 * Normalize `dsps` table rows for TTB 5110.40 header fields (proprietor, EIN,
 * plant number, location). Supports legacy/alternate attribute names.
 */

function firstNonEmpty (...vals) {
  for (const v of vals) {
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

/**
 * @param {object[]|null|undefined} dsps
 * @returns {object|null}
 */
export function pickPrimaryDsp (dsps) {
  if (!Array.isArray(dsps) || dsps.length === 0) return null
  const sorted = [...dsps].sort((a, b) => {
    const ta = new Date(a.updatedAt || a.updated_at || 0).getTime()
    const tb = new Date(b.updatedAt || b.updated_at || 0).getTime()
    return tb - ta
  })
  return sorted[0]
}

export function proprietorFromDsp (dsp) {
  if (!dsp || typeof dsp !== 'object') return ''
  return firstNonEmpty(
    dsp.proprietorName,
    dsp.proprietor,
    dsp.legalName,
    dsp.companyName,
    dsp.name
  )
}

export function einFromDsp (dsp) {
  if (!dsp || typeof dsp !== 'object') return ''
  return firstNonEmpty(dsp.ein, dsp.EIN, dsp.employerIdentificationNumber, dsp.taxId)
}

export function dspNumberFromDsp (dsp) {
  if (!dsp || typeof dsp !== 'object') return ''
  return firstNonEmpty(
    dsp.dspNumber,
    dsp.number,
    dsp.plantNumber,
    dsp.dspNo,
    dsp.ttbDspNumber,
    dsp.ttbPlantNumber
  )
}

/**
 * Single line for "Location of plant" on the PDF.
 * If `plantAddressDifferent` is true and any plant line fields are set, uses plant-only fields;
 * otherwise uses the main (bonded premises) address fields.
 */
export function plantLocationLineFromDsp (dsp) {
  if (!dsp || typeof dsp !== 'object') return ''

  const mainParts = [
    firstNonEmpty(dsp.address1, dsp.street, dsp.line1, dsp.street1, dsp.billingAddress1),
    firstNonEmpty(dsp.address2, dsp.line2, dsp.billingAddress2),
    firstNonEmpty(dsp.city, dsp.billingCity),
    firstNonEmpty(dsp.state, dsp.region, dsp.billingState),
    firstNonEmpty(dsp.zip, dsp.postalCode, dsp.billingZip)
  ].filter(Boolean)

  const plantParts = [
    firstNonEmpty(dsp.plantAddress1, dsp.plantStreet, dsp.plantLine1),
    firstNonEmpty(dsp.plantAddress2, dsp.plantLine2),
    firstNonEmpty(dsp.plantCity),
    firstNonEmpty(dsp.plantState),
    firstNonEmpty(dsp.plantZip)
  ].filter(Boolean)

  if (dsp.plantAddressDifferent === true && plantParts.length > 0) {
    return plantParts.join(', ')
  }
  return mainParts.join(', ')
}

/**
 * @param {string} reportingMonthYYYYMM - e.g. "2026-04"
 * @returns {string} e.g. "04/2026"
 */
export function reportingMonthToMmYyyy (reportingMonthYYYYMM) {
  if (!reportingMonthYYYYMM || typeof reportingMonthYYYYMM !== 'string') return ''
  const [yearStr, monthStr] = reportingMonthYYYYMM.split('-')
  if (!yearStr || !monthStr) return ''
  return `${monthStr}/${yearStr}`
}

/**
 * @param {object|null|undefined} dsp
 * @param {string} reportingMonthYYYYMM
 */
export function buildTtbHeaderFromDsp (dsp, reportingMonthYYYYMM) {
  const dspObj = dsp && typeof dsp === 'object' ? dsp : {}
  return {
    reportingMonth: reportingMonthToMmYyyy(reportingMonthYYYYMM),
    proprietor: proprietorFromDsp(dspObj),
    ein: einFromDsp(dspObj),
    plantNumber: dspNumberFromDsp(dspObj),
    location: plantLocationLineFromDsp(dspObj)
  }
}
