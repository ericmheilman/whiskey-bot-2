function getMonthRange(reportingMonth) {
  const [year, month] = reportingMonth.split('-').map(Number)
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  return { start, end }
}

function parseRecordDate(record, preferredKeys = []) {
  const candidateKeys = [...preferredKeys, 'timestamp', 'date', 'createdAt', 'updatedAt']

  for (const key of candidateKeys) {
    const value = record?.[key]
    if (!value) continue
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  return null
}

function isRecordInReportingMonth(record, reportingMonth, preferredKeys = []) {
  const parsedDate = parseRecordDate(record, preferredKeys)
  if (!parsedDate) return false
  const { start, end } = getMonthRange(reportingMonth)
  return parsedDate >= start && parsedDate < end
}

function normalizeRowsForCsv(rows) {
  if (!rows.length) return []

  const allKeys = []
  const keySet = new Set()

  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (!keySet.has(key)) {
        keySet.add(key)
        allKeys.push(key)
      }
    })
  })

  return rows.map((row) => {
    const normalizedRow = {}
    allKeys.forEach((key) => {
      normalizedRow[key] = row[key] ?? ''
    })
    return normalizedRow
  })
}

function classifyStorageOrigin(record) {
  const text = [
    record?.internalSpiritType,
    record?.spiritType,
    record?.origin,
    record?.source,
    record?.lotName,
    record?.internalLotName,
    record?.barrelNotes,
    record?.notes
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (text.includes('puerto')) return 'puertoRican'
  if (text.includes('virgin')) return 'virginIslands'
  if (text.includes('import')) return 'otherImported'
  return 'domestic'
}

export {
  classifyStorageOrigin,
  isRecordInReportingMonth,
  normalizeRowsForCsv,
  parseRecordDate
}
