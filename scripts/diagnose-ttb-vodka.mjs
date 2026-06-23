#!/usr/bin/env node
/**
 * Scan DynamoDB distillation_runs + internal_spirit_types and explain TTB Part I routing.
 *
 * Uses the default AWS credential chain (same as `aws` CLI). Table names: {dev|prod}_*
 *
 * Usage:
 *   node scripts/diagnose-ttb-vodka.mjs
 *   node scripts/diagnose-ttb-vodka.mjs --owner COGNITO_SUB --month 2026-04
 *   DDB_PREFIX=prod node scripts/diagnose-ttb-vodka.mjs
 *
 * If this prints "Table not found", your CLI profile/region is not the account where WhiskeyBot tables live.
 */

import { readFileSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb'
import { buildSpiritTypeReportingLookup } from '../src/utils/ttbPartIColumnFromSpiritType.js'
import {
  computePartIColumn,
  getHeartsProofGallons,
  spiritTypeTextForRecord
} from '../src/utils/ttbDistillationRollup.js'
import { isRecordInReportingMonth } from '../src/utils/reportExport.js'
import { dedupeDistillationRunsForReport } from '../src/utils/dedupeDistillationRuns.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadDotEnv () {
  const p = join(__dirname, '..', '.env')
  if (!existsSync(p)) return
  const text = readFileSync(p, 'utf8')
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i <= 0) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = val
  }
}

loadDotEnv()

function argVal (name) {
  const i = process.argv.indexOf(name)
  if (i === -1 || !process.argv[i + 1]) return null
  return process.argv[i + 1]
}

const ownerFilter = argVal('--owner')
const monthFilter = argVal('--month')
const prefix =
  process.env.DDB_PREFIX ||
  (process.env.VITE_ENVIRONMENT === 'prod' || process.env.VITE_ENVIRONMENT === 'production' ? 'prod' : 'dev')
const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || process.env.VITE_AWS_REGION || 'us-east-1'

const runsTable = `${prefix}_distillation_runs`
const typesTable = `${prefix}_internal_spirit_types`

async function scanAll (TableName, ownerId = null) {
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region }))
  const items = []
  let ExclusiveStartKey
  do {
    const params = { TableName, ExclusiveStartKey }
    if (ownerId) {
      params.FilterExpression = 'ownerId = :o'
      params.ExpressionAttributeValues = { ':o': ownerId }
    }
    const out = await client.send(new ScanCommand(params))
    items.push(...(out.Items || []))
    ExclusiveStartKey = out.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return items
}

console.log(`Region: ${region}, prefix: ${prefix}, tables: ${runsTable}, ${typesTable}`)
if (ownerFilter) console.log(`Filter ownerId: ${ownerFilter}`)
if (monthFilter) console.log(`Filter month (distillation only): ${monthFilter}`)

try {
  const [runs, types] = await Promise.all([
    scanAll(runsTable, ownerFilter || null),
    scanAll(typesTable, ownerFilter || null)
  ])

  console.log(`\nScanned ${types.length} internal_spirit_types, ${runs.length} distillation_runs`)

  const vodkaTypes = types.filter((t) => {
    const label = `${t.internalSpiritType || ''} ${t.name || ''}`.toLowerCase()
    return /\bvodka\b/i.test(label) || /\bgns\b/i.test(label) || /\bneutral\s+grain\b/i.test(label)
  })
  console.log(`\nSpirit types that look like vodka/GNS/neutral grain (${vodkaTypes.length}):`)
  for (const t of vodkaTypes.slice(0, 40)) {
    console.log(
      `  id=${t.id} name=${JSON.stringify(t.internalSpiritType || t.name)} reportingColumn=${t.reportingColumn || '(none)'}`
    )
  }
  if (vodkaTypes.length > 40) console.log(`  ... +${vodkaTypes.length - 40} more`)

  const lookup = buildSpiritTypeReportingLookup(types)

  let workRuns = runs
  if (monthFilter) {
    workRuns = runs.filter((r) =>
      isRecordInReportingMonth(r, monthFilter, ['timestamp', 'createdAt', 'date'])
    )
    console.log(`\nAfter month filter ${monthFilter}: ${workRuns.length} distillation run(s)`)
  }

  const rows = monthFilter
    ? dedupeDistillationRunsForReport(workRuns, getHeartsProofGallons)
    : workRuns
  if (monthFilter && workRuns.length !== rows.length) {
    console.log(`After dedupe (same as TTB report): ${rows.length} run(s)`)
  }
  if (!monthFilter) {
    console.log('\n(No --month: showing all runs for this owner/table; TTB report dedupes per month only.)')
  }

  const vodkaish = (r) => {
    const st = spiritTypeTextForRecord(r)
    return /\bvodka\b/i.test(st) || /\bgns\b/i.test(st) || /\bneutral\s+grain\b/i.test(st) || /\bgrain\s+neutral\b/i.test(st)
  }

  const interesting = rows.filter((r) => vodkaish(r) || getHeartsProofGallons(r) > 0)
  console.log(`\nRuns with "vodka/GNS/neutral grain" in text OR PG>0: ${interesting.length} (showing up to 50)`)

  let zeroPgVodkaNamed = 0
  for (const r of interesting.slice(0, 50)) {
    const pg = getHeartsProofGallons(r)
    const col = computePartIColumn(r, lookup)
    const st = spiritTypeTextForRecord(r)
    if (vodkaish(r) && pg <= 0) zeroPgVodkaNamed++

    console.log(
      `  run=${r.distillationNumber || r.id} PG=${pg.toFixed(4)} col=${col} typeId=${JSON.stringify(r.internalSpiritType)} name=${JSON.stringify(r.internalSpiritTypeName)} text=${JSON.stringify(st.slice(0, 120))}`
    )
  }

  let totalH = 0
  for (const r of rows) {
    if (computePartIColumn(r, lookup) === 'H') totalH += getHeartsProofGallons(r)
  }

  console.log(`\n--- Summary (all ${rows.length} runs after filters) ---`)
  console.log(`Total proof gallons rolled to Part I column H (Vodka): ${totalH.toFixed(4)}`)
  if (zeroPgVodkaNamed > 0) {
    console.log(
      `\nNOTE: ${zeroPgVodkaNamed} run(s) in the sample look like vodka/GNS but have 0 hearts PG (pgHearts/totalYield×proof). The PDF will show nothing for those until PG is populated.`
    )
  }

  const byCol = {}
  for (const r of rows) {
    const c = computePartIColumn(r, lookup)
    byCol[c] = (byCol[c] || 0) + getHeartsProofGallons(r)
  }
  console.log('PG by Part I column:', JSON.stringify(byCol, null, 2))
} catch (e) {
  console.error('\nScan failed:', e.name, e.message)
  if (e.name === 'ResourceNotFoundException') {
    console.error(
      '\nNo DynamoDB table in this account/region. Use the AWS profile that owns dev_distillation_runs, or set AWS_REGION, or create tables.'
    )
  }
  process.exitCode = 1
}
