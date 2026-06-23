import { PDFDocument } from 'pdf-lib'
import { drawPage1TableHorizontalLines } from './ttb5110Page1HorizontalGrid.js'

/** Public URL for the blank TTB F 5110.40 template (served from /public). */
export const BLANK_TTB_5110_40_URL = '/templates/reports/TTB_F_5110.40_blank.pdf'

/**
 * Remove AcroForm fields from a loaded document so viewers do not show gray field boxes.
 * @param {import('pdf-lib').PDFDocument} doc
 */
export function stripPdfFormFields (doc) {
  const form = doc.getForm()
  const fields = form.getFields()
  for (let i = fields.length - 1; i >= 0; i--) {
    form.removeField(fields[i])
  }
}

/**
 * Fetch the blank TTB PDF, strip form fields (no gray boxes), and trigger a download.
 * @param {string} [filename] - Suggested download filename
 */
export async function downloadBlankTtb5110Pdf (filename = 'TTB_F_5110.40_blank.pdf') {
  const res = await fetch(BLANK_TTB_5110_40_URL)
  if (!res.ok) {
    throw new Error(`Failed to load blank TTB PDF: ${res.status}`)
  }
  const templateBytes = await res.arrayBuffer()
  const doc = await PDFDocument.load(templateBytes)
  stripPdfFormFields(doc)
  drawPage1TableHorizontalLines(doc.getPage(0))
  const pdfBytes = await doc.save()
  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
