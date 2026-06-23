import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'
import { stripPdfFormFields } from './downloadBlankTtbPdf.js'
import { drawPage1TableHorizontalLines } from './ttb5110Page1HorizontalGrid.js'

/**
 * @typedef {Object} TTBProductionReportData
 * @property {string}  reportingMonth        - "01/2026" or "January 2026"
 * @property {string}  proprietor
 * @property {string}  ein                   - "81-4817582"
 * @property {string}  plantNumber           - "DSP-SC-21043"
 * @property {string}  location
 *
 * Simple convenience fields (mapped to specific Part I / III / materials cells):
 * @property {number}  [enteredInStorageAccount]
 * @property {number}  [producedTotal]
 * @property {number}  [total]
 * @property {number}  [bourbonNewCooperage]
 * @property {{ cornPounds?: number, ryePounds?: number, wheatPounds?: number }} [simpleMaterials]
 *
 * Detailed grid data produced by the React component (takes precedence):
 * @property {Record<string, number>}            [partI]       - "{line}{col}" e.g. "14B", "11L"
 * @property {Record<string, number|string>}     [partII]
 * @property {Record<string, number|string>}     [partIII]
 * @property {Record<string, number|string>}     [partIV]
 * @property {Record<string, number|string>}     [partV]
 * @property {Record<string, number|string>}     [materials]   - "{line}{suffix}" e.g. "1B"
 *
 * @property {string}  [date]
 * @property {string}  [proprietorSignature]
 */

const TEMPLATE_URL = '/templates/reports/TTB_F_5110.40_blank.pdf'

// ---------------------------------------------------------------------------
// Page 1 coordinate map (landscape 1152 × 612, rotation = 0°)
// PDF origin is bottom-left. Y increases upward.
// All values extracted from the blank TTB F 5110.40 form field rectangles.
// ---------------------------------------------------------------------------

// Header field rects: { x, y (bottom), w, h }
const HEADER = {
  proprietor:  { x: 490, y: 565, maxW: 360 },
  einPrefix:   { x: 865, y: 566 },
  einSuffix:   { x: 895, y: 566 },
  monthYear:   { x: 975, y: 565 },
  location:    { x: 482, y: 542, maxW: 480 },
  plantNumber: { x: 1005, y: 542 }
}

// Part I grid: 17 transaction lines × 11 columns (B through L).
// Column X positions (left edge) and widths.
const PART_I_COLS = {
  B: { x: 263.3, w: 80.4 },   // Whisky 160° and Under
  C: { x: 347.1, w: 86.1 },   // Whisky Over 160°
  D: { x: 436.4, w: 69.5 },   // Brandy 170° and Under
  E: { x: 509.0, w: 68.5 },   // Brandy Over 170°
  F: { x: 581.3, w: 68.5 },   // Rum
  G: { x: 653.1, w: 68.1 },   // Gin
  H: { x: 724.7, w: 69.3 },   // Vodka
  I: { x: 796.9, w: 86.4 },   // Alcohol & Spirits 190° and Over
  J: { x: 887.3, w: 80.3 },   // Under 190°
  K: { x: 970.5, w: 69.5 },   // Other
  L: { x: 1042.8, w: 80.1 }   // Total
}

// Row bottom-Y for each Part I transaction line (1-indexed).
const PART_I_ROWS = {
  1: 467.2, 2: 455.1, 3: 443.0, 4: 430.5, 5: 418.5,
  6: 406.5, 7: 394.5, 8: 382.5, 9: 370.5, 10: 358.5,
  11: 346.5, 12: 327.1, 13: 312.8, 14: 298.4, 15: 284.1,
  16: 269.9, 17: 241.1
}

// Part II rows (proof gallons column only, x from Text10)
const PART_II = { x: 173, w: 86.5, rows: [154.5, 142.5, 131, 119.8, 106.5, 94.5, 83.6, 71.1] }

// Part III columns: New Cooperage (B), Used Cooperage (C), Deposited in Tanks (D)
const PART_III_COLS = {
  B: { x: 347.5, w: 87 },
  C: { x: 437.5, w: 87 },
  D: { x: 526.5, w: 87 }
}
const PART_III_ROWS = [154.5, 142.5, 131, 119.3, 107, 94.5, 83.6, 71.1]

// Part IV (Brandy by kind)
const PART_IV = { x: 815, w: 98.8, rows: [154.5, 142.5, 131, 119.3, 107, 94.5, 83.6, 71.1] }

// Part V: Kind (a) and Proof Gallon (b)
const PART_V_KIND = { x: 927.6, w: 95.4 }
const PART_V_PG   = { x: 1025, w: 99.5 }
const PART_V_ROWS  = [154.5, 142.5, 131, 119.3, 107, 94.5, 83.6, 71.1]

// ---------------------------------------------------------------------------
// Page 2 coordinate map (1152 × 612, rotation = 90° → displays as portrait)
// Text must be drawn with rotate=degrees(90) to appear horizontal.
// Material rows go across the x-axis; columns go across the y-axis.
// ---------------------------------------------------------------------------

// Material row x-positions (center of each ~20pt-wide slot)
const MAT_ROW_X = {
  1: 156, 2: 180, 3: 204, 4: 228, 5: 252, 6: 276,
  7: 300, 8: 324, 9: 383, 10: 407, 11: 432, 12: 455,
  13: 479, 14: 516, 15: 539, 16: 564, 17: 588,
  18: 624, 19: 648, 20: 672, 21: 696, 22: 719, 23: 719
}

// Material column y-positions (bottom edge of each column band)
const MAT_COL_Y = {
  B: 252,   // Pounds – Production
  C: 340,   // Gallons – Production
  D: 428,   // Pounds – Manufacture
  E: 518    // Gallons – Manufacture
}

// Signature / Date on page 2 (rotated)
const P2_SIGNATURE = { x: 778, y: 150 }
const P2_DATE      = { x: 778, y: 28 }

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmt (v) {
  if (v === undefined || v === null || v === '' || v === 0) return null
  return typeof v === 'number' ? v.toFixed(2) : String(v)
}

function drawRight (page, font, text, col, y, size) {
  if (!text) return
  const tw = font.widthOfTextAtSize(text, size)
  page.drawText(text, {
    x: col.x + col.w - tw - 2,
    y: y + 3,
    size,
    font,
    color: rgb(0, 0, 0)
  })
}

function drawLeft (page, font, text, x, y, size, maxW) {
  if (!text) return
  let s = text
  if (maxW) {
    while (font.widthOfTextAtSize(s, size) > maxW && size > 5) size -= 0.5
  }
  page.drawText(s, { x, y, size, font, color: rgb(0, 0, 0) })
}

function drawRotated (page, font, text, x, y, size) {
  if (!text) return
  page.drawText(text, {
    x, y, size, font,
    color: rgb(0, 0, 0),
    rotate: degrees(90)
  })
}

function drawRotatedRight (page, font, text, x, y, colHeight, size) {
  if (!text) return
  const tw = font.widthOfTextAtSize(text, size)
  page.drawText(text, {
    x,
    y: y + colHeight - tw - 4,
    size, font,
    color: rgb(0, 0, 0),
    rotate: degrees(90)
  })
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

/**
 * Load the blank TTB F 5110.40 template, strip all form fields (removes gray
 * backgrounds), and draw data values directly onto the pages with drawText().
 *
 * @param {TTBProductionReportData} data
 * @returns {Promise<Uint8Array>}
 */
export async function generateTTBProductionReport (data) {
  const templateBytes = await fetch(TEMPLATE_URL).then(r => {
    if (!r.ok) throw new Error(`Failed to load TTB template: ${r.status}`)
    return r.arrayBuffer()
  })

  const doc = await PDFDocument.load(templateBytes)
  stripPdfFormFields(doc)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page1 = doc.getPage(0)
  const page2 = doc.getPage(1)
  const S = 9   // default font size for data cells
  const SH = 10 // header font size

  drawPage1TableHorizontalLines(page1)

  // ================================================================
  // PAGE 1 — Header
  // ================================================================
  drawLeft(page1, font, data.proprietor, HEADER.proprietor.x, HEADER.proprietor.y, SH, HEADER.proprietor.maxW)

  if (data.ein) {
    const digits = data.ein.replace(/[^0-9]/g, '')
    drawLeft(page1, font, digits.slice(0, 2), HEADER.einPrefix.x, HEADER.einPrefix.y, SH)
    drawLeft(page1, font, digits.slice(2, 9), HEADER.einSuffix.x, HEADER.einSuffix.y, SH)
  }

  drawLeft(page1, font, data.reportingMonth, HEADER.monthYear.x, HEADER.monthYear.y, SH)
  drawLeft(page1, font, data.location, HEADER.location.x, HEADER.location.y, 8, HEADER.location.maxW)
  drawLeft(page1, font, data.plantNumber, HEADER.plantNumber.x, HEADER.plantNumber.y, SH)

  // ================================================================
  // PAGE 1 — Part I grid
  // ================================================================
  // Merge simple convenience fields into partI if detailed data missing
  const pI = { ...(data.partI || {}) }
  if (!data.partI) {
    if (data.enteredInStorageAccount) {
      pI['11B'] = data.enteredInStorageAccount
      pI['11L'] = data.enteredInStorageAccount
    }
    if (data.producedTotal) {
      pI['14B'] = data.producedTotal
      pI['14L'] = data.producedTotal
    }
    if (data.total) {
      pI['17B'] = data.total
      pI['17L'] = data.total
    }
  }

  for (const [key, value] of Object.entries(pI)) {
    const m = key.match(/^(\d+)([A-L])$/)
    if (!m) continue
    const line = parseInt(m[1], 10)
    const col = m[2]
    const rowY = PART_I_ROWS[line]
    const colDef = PART_I_COLS[col]
    if (rowY === undefined || !colDef) continue
    drawRight(page1, font, fmt(value), colDef, rowY, S)
  }

  // ================================================================
  // PAGE 1 — Part II
  // ================================================================
  const pII = { ...(data.partII || {}) }
  for (const [key, value] of Object.entries(pII)) {
    const m = key.match(/^(\d+)B$/)
    if (!m) continue
    const line = parseInt(m[1], 10) - 1
    if (line < 0 || line >= PART_II.rows.length) continue
    drawRight(page1, font, fmt(value), { x: PART_II.x, w: PART_II.w }, PART_II.rows[line], S)
  }

  // ================================================================
  // PAGE 1 — Part III (Whisky by kind & cooperage)
  // ================================================================
  const pIII = { ...(data.partIII || {}) }
  if (!data.partIII && data.bourbonNewCooperage) {
    pIII['1B'] = data.bourbonNewCooperage
  }
  for (const [key, value] of Object.entries(pIII)) {
    const m = key.match(/^(\d+)([BCD])$/)
    if (!m) continue
    const line = parseInt(m[1], 10) - 1
    const col = m[2]
    if (line < 0 || line >= PART_III_ROWS.length) continue
    const colDef = PART_III_COLS[col]
    if (!colDef) continue
    drawRight(page1, font, fmt(value), colDef, PART_III_ROWS[line], S)
  }

  // ================================================================
  // PAGE 1 — Part IV (Brandy by kind)
  // ================================================================
  if (data.partIV) {
    for (const [key, value] of Object.entries(data.partIV)) {
      const m = key.match(/^(\d+)B$/)
      if (!m) continue
      const line = parseInt(m[1], 10) - 1
      if (line < 0 || line >= PART_IV.rows.length) continue
      drawRight(page1, font, fmt(value), { x: PART_IV.x, w: PART_IV.w }, PART_IV.rows[line], S)
    }
  }

  // ================================================================
  // PAGE 1 — Part V (Used in redistillation)
  // ================================================================
  if (data.partV) {
    for (const [key, value] of Object.entries(data.partV)) {
      const m = key.match(/^(\d+)([AB])$/)
      if (!m) continue
      const line = parseInt(m[1], 10) - 1
      const suffix = m[2]
      if (line < 0 || line >= PART_V_ROWS.length) continue
      if (suffix === 'A') {
        drawLeft(page1, font, String(value), PART_V_KIND.x + 2, PART_V_ROWS[line] + 3, 8, PART_V_KIND.w - 4)
      } else {
        drawRight(page1, font, fmt(value), { x: PART_V_PG.x, w: PART_V_PG.w }, PART_V_ROWS[line], S)
      }
    }
  }

  // ================================================================
  // PAGE 2 — Materials Used (rotated page, text drawn with 90°)
  // ================================================================
  // Merge simple materials into the keyed format if no detailed data
  const mats = {}
  if (data.materials) {
    if (data.materials.cornPounds !== undefined || data.materials.ryePounds !== undefined || data.materials.wheatPounds !== undefined) {
      if (data.materials.cornPounds) mats['1B'] = data.materials.cornPounds
      if (data.materials.ryePounds) mats['2B'] = data.materials.ryePounds
      if (data.materials.wheatPounds) mats['4B'] = data.materials.wheatPounds
    } else {
      Object.assign(mats, data.materials)
    }
  }

  for (const [key, value] of Object.entries(mats)) {
    const m = key.match(/^(\d+)([A-E])$/)
    if (!m) continue
    const line = parseInt(m[1], 10)
    const suffix = m[2]
    const rowX = MAT_ROW_X[line]
    const colY = MAT_COL_Y[suffix]
    if (rowX === undefined || colY === undefined) continue

    const text = fmt(value)
    if (!text) continue
    drawRotated(page2, font, text, rowX, colY, 8)
  }

  // Signature and date on page 2
  if (data.proprietorSignature) {
    drawRotated(page2, font, data.proprietorSignature, P2_SIGNATURE.x, P2_SIGNATURE.y, 9)
  }
  if (data.date) {
    drawRotated(page2, font, data.date, P2_DATE.x, P2_DATE.y, 9)
  }

  return doc.save()
}

// ---------------------------------------------------------------------------
// Download helper
// ---------------------------------------------------------------------------

/**
 * Generate the filled PDF and trigger a browser download.
 * @param {TTBProductionReportData} data
 * @param {string} [filename]
 */
export async function downloadTTBProductionReport (data, filename) {
  const pdfBytes = await generateTTBProductionReport(data)
  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename || `TTB_Production_Report_${data.reportingMonth.replace(/\//g, '-')}.pdf`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
