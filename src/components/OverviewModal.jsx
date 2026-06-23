import { useRef } from 'react'

function OverviewModal({ isOpen, onClose, item, config }) {
  const contentRef = useRef(null)

  if (!isOpen || !item) return null

  const fields = config?.columnMap
    ? Object.entries(config.columnMap).map(([key, col]) => ({
        key,
        label: col.excelColumn || key,
        type: col.type || 'string',
      }))
    : Object.keys(item)
        .filter((k) => k !== 'id' && k !== 'ownerId')
        .map((key) => ({ key, label: key, type: 'string' }))

  const formatValue = (value, type) => {
    if (value === null || value === undefined || value === '') return '—'
    if (type === 'date') {
      try {
        return new Date(value).toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      } catch {
        return String(value)
      }
    }
    if (type === 'number' || type === 'integer') {
      const num = Number(value)
      return isNaN(num) ? String(value) : num.toLocaleString()
    }
    return String(value)
  }

  const handlePrint = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    const title = config?.displayName || 'Record Overview'
    const rows = fields
      .map(
        (f) => `
      <tr>
        <td style="padding:6px 12px;font-weight:600;border-bottom:1px solid #ddd;white-space:nowrap">${f.label}</td>
        <td style="padding:6px 12px;border-bottom:1px solid #ddd">${formatValue(item[f.key], f.type)}</td>
      </tr>`
      )
      .join('')
    printWindow.document.write(`<html><head><title>${title}</title></head><body style="font-family:sans-serif;padding:24px">
      <h2 style="margin-bottom:16px">${title}</h2>
      <table style="border-collapse:collapse;width:100%">${rows}</table>
    </body></html>`)
    printWindow.document.close()
    printWindow.print()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-raised border border-border rounded-lg shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-txt-primary">
            Overview: {config?.displayName || 'Record'}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="text-txt-muted hover:text-accent-gold transition-colors"
              title="Print"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
            </button>
            <button onClick={onClose} className="text-txt-muted hover:text-txt-primary transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={contentRef} className="flex-1 overflow-auto px-6 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {fields.map((field) => (
              <div key={field.key} className="py-1">
                <dt className="text-[11px] font-medium text-txt-muted uppercase tracking-wide">
                  {field.label}
                </dt>
                <dd className="text-sm text-txt-primary mt-0.5 break-words">
                  {formatValue(item[field.key], field.type)}
                </dd>
              </div>
            ))}
          </div>

          {/* Show ID at bottom */}
          {item.id && (
            <div className="mt-4 pt-3 border-t border-border">
              <span className="text-[10px] text-txt-muted">ID: {item.id}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-3 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-txt-primary bg-base border border-border rounded-lg hover:bg-raised transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default OverviewModal
