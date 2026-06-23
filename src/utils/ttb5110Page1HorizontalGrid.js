/**
 * Horizontal table rules for TTB F 5110.40 page 1. Stripping AcroForm fields can
 * remove widget borders; redraw lines so Parts I–V read as boxed cells.
 * Keep geometry aligned with generateTTBProductionReport.js cell coordinates.
 */
import { rgb } from 'pdf-lib'

const PART_I_COLS = {
  B: { x: 263.3, w: 80.4 },
  L: { x: 1042.8, w: 80.1 }
}

const PART_I_ROWS = {
  1: 467.2, 2: 455.1, 3: 443.0, 4: 430.5, 5: 418.5,
  6: 406.5, 7: 394.5, 8: 382.5, 9: 370.5, 10: 358.5,
  11: 346.5, 12: 327.1, 13: 312.8, 14: 298.4, 15: 284.1,
  16: 269.9, 17: 241.1
}

/** Part II row baselines (aligns Part II proof-gallon column with II–V block). */
const PART_II_ROWS = [154.5, 142.5, 131, 119.8, 106.5, 94.5, 83.6, 71.1]

const PART_V_PG = { x: 1025, w: 99.5 }

const GRID_STROKE = rgb(0.4, 0.4, 0.4)
const GRID_WIDTH = 0.4

function drawHorizontalRule (page, y, x1, x2) {
  page.drawLine({
    start: { x: x1, y },
    end: { x: x2, y },
    thickness: GRID_WIDTH,
    color: GRID_STROKE
  })
}

/**
 * @param {import('pdf-lib').PDFPage} page - first page of 5110.40 (landscape)
 */
export function drawPage1TableHorizontalLines (page) {
  const part1Left = PART_I_COLS.B.x - 36
  const part1Right = PART_I_COLS.L.x + PART_I_COLS.L.w

  const row1H = PART_I_ROWS[1] - PART_I_ROWS[2]
  drawHorizontalRule(page, PART_I_ROWS[1] + row1H, part1Left, part1Right)
  for (let n = 1; n <= 17; n++) {
    drawHorizontalRule(page, PART_I_ROWS[n], part1Left, part1Right)
  }
  let sumH = 0
  let cntH = 0
  for (let n = 1; n <= 14; n++) {
    sumH += PART_I_ROWS[n] - PART_I_ROWS[n + 1]
    cntH++
  }
  const avgPart1RowH = sumH / cntH
  drawHorizontalRule(page, PART_I_ROWS[17] - avgPart1RowH, part1Left, part1Right)

  const blockLeft = 48
  const blockRight = PART_V_PG.x + PART_V_PG.w
  const p2 = PART_II_ROWS
  const p2RowH = p2[0] - p2[1]
  drawHorizontalRule(page, p2[0] + p2RowH, blockLeft, blockRight)
  for (let i = 0; i < p2.length; i++) {
    drawHorizontalRule(page, p2[i], blockLeft, blockRight)
  }
  drawHorizontalRule(page, p2[p2.length - 1] - p2RowH, blockLeft, blockRight)
}
