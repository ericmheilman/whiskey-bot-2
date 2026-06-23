import { parseRecordDate } from './reportExport.js'

/**
 * Proof gallons rounded to hundredths for duplicate matching (float-safe).
 */
export function roundProofGallons (pg) {
  return Math.round(pg * 100) / 100
}

function runTimeMs (record) {
  const d = parseRecordDate(record, ['createdAt', 'timestamp', 'date'])
  return d ? d.getTime() : 0
}

/**
 * Prefer display name so duplicate rows match; fall back to spirit type id.
 */
function spiritKey (record) {
  const name = String(record.internalSpiritTypeName ?? '').trim().toLowerCase()
  const id = String(record.internalSpiritType ?? '').trim().toLowerCase()
  return name || id || ''
}

function accountKey (record) {
  return String(record.heartsAccount ?? record.account ?? '').trim().toLowerCase()
}

/**
 * Collapse duplicate distillation runs before TTB production totals / PDF.
 *
 * Rules:
 * 1. Rows with an empty distillationNumber are never merged with each other; duplicate `id` keeps newest timestamp.
 * 2. Rows with a distillationNumber: group by (number, spiritKey, accountKey, PG rounded to 0.01). `lotName` is
 *    intentionally ignored — double-submits often differ only by lot/blank lot.
 * 3. Within each group, keep the row with the latest createdAt / timestamp / date.
 *
 * @param {object[]} records - already filtered to the reporting month
 * @param {(r: object) => number} getProofGallons
 * @returns {object[]}
 */
export function dedupeDistillationRunsForReport (records, getProofGallons) {
  const withoutRunNumber = []
  const withRunNumber = []

  for (const r of records) {
    if (String(r.distillationNumber ?? '').trim()) withRunNumber.push(r)
    else withoutRunNumber.push(r)
  }

  let anon = 0
  const byId = new Map()
  for (const r of withoutRunNumber) {
    const id = r.id ?? `__anon_${anon++}`
    const prev = byId.get(id)
    if (!prev || runTimeMs(r) >= runTimeMs(prev)) byId.set(id, r)
  }
  const uniqueNoNumber = [...byId.values()]

  const bestBySignature = new Map()
  for (const r of withRunNumber) {
    const num = String(r.distillationNumber).trim()
    const pg = roundProofGallons(getProofGallons(r))
    const gkey = `${num}\u0000${spiritKey(r)}\u0000${accountKey(r)}\u0000${pg}`
    const prev = bestBySignature.get(gkey)
    if (!prev || runTimeMs(r) > runTimeMs(prev)) bestBySignature.set(gkey, r)
  }

  return [...uniqueNoNumber, ...bestBySignature.values()]
}
