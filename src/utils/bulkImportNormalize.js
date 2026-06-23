/**
 * WhiskeySystems / Excel bulk export helpers so Dynamo rows match in-app + TTB rollup expectations.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Trim keys and replace non-breaking spaces (common in Excel) so columnMap names match.
 */
export function normalizeExcelRowKeys (row) {
  if (!row || typeof row !== 'object') return row
  const out = {}
  for (const [k, v] of Object.entries(row)) {
    const nk = String(k).replace(/\u00a0/g, ' ').trim()
    out[nk] = v
  }
  return out
}

/**
 * After columnMap → distillation_runs item: trim strings, mirror spirit name for TTB, fix NA account.
 */
export function normalizeDistillationRunAfterBulkImport (item) {
  if (!item || typeof item !== 'object') return item

  if (item.internalSpiritType != null) {
    item.internalSpiritType = String(item.internalSpiritType).trim()
  }
  if (item.distillationNumber != null) {
    item.distillationNumber = String(item.distillationNumber).trim()
  }
  if (item.lotName != null) {
    item.lotName = String(item.lotName).trim()
  }
  for (const k of ['notes', 'headsAccount', 'heartsAccount', 'tailsAccount', 'feintsAccount', 'lowWinesAccount']) {
    if (item[k] != null) item[k] = String(item[k]).trim()
  }

  const ha = (item.heartsAccount || '').toLowerCase()
  if (ha === 'na' || ha === 'n/a' || ha === '') {
    item.heartsAccount = 'production'
  }
  if (!item.account) {
    item.account = item.heartsAccount || 'production'
  }

  const t = item.internalSpiritType
  if (t && !item.internalSpiritTypeName && !UUID_RE.test(t)) {
    item.internalSpiritTypeName = t
  }

  return item
}

export function postNormalizeBulkItem (tableName, item) {
  if (tableName === 'distillation_runs') {
    normalizeDistillationRunAfterBulkImport(item)
  }
  return item
}
