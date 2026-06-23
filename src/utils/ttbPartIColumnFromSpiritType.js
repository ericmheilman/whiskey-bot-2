/**
 * Maps Internal Spirit Type "reporting column" (Settings) to TTB F 5110.40 Part I
 * data columns B–L. Must stay aligned with NewInternalSpiritType.jsx options.
 */
export const REPORTING_COLUMN_TO_PART_I_COL = {
  Whiskey160AndUnder: 'B',
  WhiskeyOver160: 'C',
  Whiskey160AndOver: 'C',
  Brandy170AndUnder: 'D',
  BrandyOver170: 'E',
  Rum: 'F',
  Gin: 'G',
  Vodka: 'H',
  Spirits190AndOver: 'I',
  SpiritsUnder190: 'J',
  Other: 'K',
  Wine: 'K'
}

/**
 * Resolve stored reportingColumn string to Part I column (handles case drift).
 * @param {string|undefined} rc
 * @returns {string|undefined} B–L
 */
export function reportingColumnValueToPartICol (rc) {
  if (!rc || typeof rc !== 'string') return undefined
  if (REPORTING_COLUMN_TO_PART_I_COL[rc]) return REPORTING_COLUMN_TO_PART_I_COL[rc]
  const k = Object.keys(REPORTING_COLUMN_TO_PART_I_COL).find(
    (key) => key.toLowerCase() === rc.trim().toLowerCase()
  )
  return k ? REPORTING_COLUMN_TO_PART_I_COL[k] : undefined
}

/**
 * Build lookup from internal_spirit_types: by id and by display name (lowercase).
 * Name fallback fixes runs where internalSpiritType id is missing but internalSpiritTypeName matches a type.
 *
 * @param {Array<{ id?: string, reportingColumn?: string, internalSpiritType?: string, name?: string }>} spiritTypes
 * @returns {{ byId: Map<string, string>, byNameLower: Map<string, string> }} maps to reportingColumn value
 */
export function buildSpiritTypeReportingLookup (spiritTypes) {
  const byId = new Map()
  const byNameLower = new Map()
  for (const st of spiritTypes || []) {
    const rc = st?.reportingColumn
    if (!rc || typeof rc !== 'string') continue
    const id = st.id != null ? String(st.id).trim() : ''
    if (id) byId.set(id, rc)
    const label = String(st.internalSpiritType || st.name || '').trim().toLowerCase()
    if (label) byNameLower.set(label, rc)
  }
  return { byId, byNameLower }
}

/**
 * Raw `reportingColumn` string from internal_spirit_types (e.g. "Vodka") for this run.
 * @param {{ internalSpiritType?: string, internalSpiritTypeName?: string }} record
 * @param {{ byId: Map<string, string>, byNameLower: Map<string, string> }} lookup
 * @returns {string|undefined}
 */
export function resolveSpiritTypeReportingColumn (record, lookup) {
  if (!lookup) return undefined
  let rc
  const rawType = record?.internalSpiritType
  if (rawType != null && String(rawType).trim() !== '') {
    const idStr = String(rawType).trim()
    rc = lookup.byId.get(idStr)
    if (!rc) rc = lookup.byNameLower.get(idStr.toLowerCase())
  }
  if (!rc) {
    const nm = String(record?.internalSpiritTypeName || '').trim().toLowerCase()
    if (nm) rc = lookup.byNameLower.get(nm)
  }
  // Run display name vs catalog label mismatch (only for Vodka — avoid grabbing "rye" inside another string)
  if (!rc && lookup.byNameLower?.size && record?.internalSpiritTypeName) {
    const hay = String(record.internalSpiritTypeName).trim().toLowerCase()
    for (const [label, column] of lookup.byNameLower) {
      if (column !== 'Vodka' || label.length < 4) continue
      if (hay === label || hay.includes(label) || label.includes(hay)) {
        rc = column
        break
      }
    }
  }
  return rc
}

/**
 * Part I column from a distillation record using spirit-type settings.
 * @param {{ internalSpiritType?: string, internalSpiritTypeName?: string }} record
 * @param {{ byId: Map<string, string>, byNameLower: Map<string, string> }} lookup
 * @returns {string|undefined} B–L
 */
export function partIColFromSpiritTypeRecord (record, lookup) {
  return reportingColumnValueToPartICol(resolveSpiritTypeReportingColumn(record, lookup))
}

/** @deprecated Prefer buildSpiritTypeReportingLookup + partIColFromSpiritTypeRecord */
export function buildReportingColumnBySpiritId (spiritTypes) {
  return buildSpiritTypeReportingLookup(spiritTypes)
}

/** @deprecated Prefer partIColFromSpiritTypeRecord */
export function partIColFromSpiritTypeId (spiritTypeId, reportingColBySpiritId) {
  if (!spiritTypeId || !reportingColBySpiritId) return undefined
  if (reportingColBySpiritId instanceof Map) {
    const rc = reportingColBySpiritId.get(String(spiritTypeId).trim())
    return reportingColumnValueToPartICol(rc)
  }
  return partIColFromSpiritTypeRecord(
    { internalSpiritType: spiritTypeId },
    reportingColBySpiritId
  )
}
