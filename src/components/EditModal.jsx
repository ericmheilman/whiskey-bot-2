import { useState, useEffect } from 'react'
import dynamoDBService from '../services/dynamodb'
import useUserId from '../hooks/useUserId'

function EditModal({ isOpen, onClose, item, config, onSaveComplete }) {
  const userId = useUserId()
  const [formData, setFormData] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (item) {
      setFormData({ ...item })
      setError(null)
    }
  }, [item])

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

  const handleChange = (key, value, type) => {
    let parsed = value
    if ((type === 'number' || type === 'integer') && value !== '') {
      parsed = type === 'integer' ? parseInt(value, 10) : parseFloat(value)
      if (isNaN(parsed)) parsed = value
    }
    setFormData((prev) => ({ ...prev, [key]: parsed }))
  }

  const handleSave = async () => {
    if (!userId) {
      setError('You must be signed in to edit records.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await dynamoDBService.putItem(config.tableName, formData, userId)
      if (onSaveComplete) onSaveComplete()
      onClose()
    } catch (err) {
      console.error('Error saving item:', err)
      setError(`Failed to save: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const getInputType = (type) => {
    if (type === 'number' || type === 'integer') return 'number'
    if (type === 'date') return 'datetime-local'
    return 'text'
  }

  const formatForInput = (value, type) => {
    if (value === null || value === undefined) return ''
    if (type === 'date' && value) {
      try {
        const d = new Date(value)
        if (!isNaN(d.getTime())) {
          return d.toISOString().slice(0, 16)
        }
      } catch {
        // fall through
      }
    }
    return String(value)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-raised border border-border rounded-lg shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-txt-primary">
            Edit: {config?.displayName || 'Record'}
          </h2>
          <button onClick={onClose} className="text-txt-muted hover:text-txt-primary transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-4">
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {fields.map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] font-medium text-txt-muted uppercase tracking-wide mb-1">
                  {field.label}
                </label>
                <input
                  type={getInputType(field.type)}
                  value={formatForInput(formData[field.key], field.type)}
                  onChange={(e) => handleChange(field.key, e.target.value, field.type)}
                  step={field.type === 'number' ? 'any' : undefined}
                  className="w-full px-3 py-1.5 text-sm bg-base border border-border rounded-lg text-txt-primary placeholder-txt-muted focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/30 transition-colors"
                />
              </div>
            ))}
          </div>

          {/* Show ID */}
          {item.id && (
            <div className="mt-4 pt-3 border-t border-border">
              <span className="text-[10px] text-txt-muted">ID: {item.id}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-3 border-t border-border">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-txt-primary bg-base border border-border rounded-lg hover:bg-raised transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-black bg-accent-gold rounded-lg hover:bg-accent-gold-light transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default EditModal
