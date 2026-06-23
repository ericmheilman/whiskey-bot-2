import { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import dynamoDBService from '../services/dynamodb'
import useUserId from '../hooks/useUserId'
import { normalizeExcelRowKeys, postNormalizeBulkItem } from '../utils/bulkImportNormalize'
import { useAuth } from '@gdnaio/cognito-auth'

function BulkUploadModal({ isOpen, onClose, onUploadComplete, uploadConfig }) {
  const userId = useUserId()
  const { user: authUser } = useAuth()
  const fileInputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [parsedData, setParsedData] = useState([])
  const [previewData, setPreviewData] = useState([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [errors, setErrors] = useState([])
  const [step, setStep] = useState('select') // select, preview, uploading, done

  if (!isOpen) return null

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0]
    if (!selectedFile) return

    if (!selectedFile.name.match(/\.(xlsx|xls|csv)$/i)) {
      setErrors(['Please select an Excel file (.xlsx, .xls) or CSV file (.csv)'])
      return
    }

    setFile(selectedFile)
    setErrors([])
    parseFile(selectedFile)
  }

  const parseFile = (file) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null }).map(normalizeExcelRowKeys)

        if (jsonData.length === 0) {
          setErrors(['The file appears to be empty. Please check and try again.'])
          return
        }

        const mapped = mapDataToModel(jsonData)
        setParsedData(mapped)
        setPreviewData(mapped.slice(0, 10))
        setStep('preview')
      } catch (err) {
        console.error('Error parsing file:', err)
        setErrors(['Failed to parse the file. Please ensure it is a valid Excel file.'])
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const mapDataToModel = (rows) => {
    const { columnMap, tableName } = uploadConfig
    return rows.map((row) => {
      const item = { id: crypto.randomUUID() }

      for (const [dbField, mapping] of Object.entries(columnMap)) {
        const { excelColumn, type, defaultValue } = typeof mapping === 'string'
          ? { excelColumn: mapping, type: 'string', defaultValue: null }
          : mapping

        // Try exact match first, then case-insensitive
        let rawValue = row[excelColumn]
        if (rawValue === undefined) {
          const key = Object.keys(row).find(k => k.toLowerCase().trim() === excelColumn.toLowerCase().trim())
          if (key) rawValue = row[key]
        }

        if (rawValue === undefined || rawValue === null || rawValue === '') {
          item[dbField] = defaultValue !== undefined ? defaultValue : (type === 'number' ? 0 : '')
          continue
        }

        switch (type) {
          case 'number':
            item[dbField] = typeof rawValue === 'number' ? rawValue : parseFloat(rawValue) || 0
            break
          case 'integer':
            item[dbField] = typeof rawValue === 'number' ? Math.round(rawValue) : parseInt(rawValue) || 0
            break
          case 'date':
            if (rawValue instanceof Date) {
              item[dbField] = rawValue.toISOString()
            } else {
              const d = new Date(rawValue)
              item[dbField] = isNaN(d.getTime()) ? String(rawValue) : d.toISOString()
            }
            break
          default:
            item[dbField] = String(rawValue)
        }
      }

      // Add metadata fields
      item.user = authUser?.email || authUser?.name || userId || ''
      item.userEmail = authUser?.email || ''
      item.createdAt = new Date().toISOString()
      item.uploadedVia = 'bulk_upload'

      postNormalizeBulkItem(tableName, item)
      return item
    })
  }

  const handleUpload = async () => {
    if (!userId) {
      setErrors(['You must be signed in to upload data.'])
      return
    }

    setStep('uploading')
    setUploading(true)
    setProgress({ current: 0, total: parsedData.length })
    const uploadErrors = []

    for (let i = 0; i < parsedData.length; i++) {
      try {
        await dynamoDBService.putItem(uploadConfig.tableName, parsedData[i], userId)
        setProgress({ current: i + 1, total: parsedData.length })
      } catch (err) {
        uploadErrors.push(`Row ${i + 1}: ${err.message}`)
        setProgress({ current: i + 1, total: parsedData.length })
      }
    }

    setUploading(false)
    setErrors(uploadErrors)
    setStep('done')

    if (uploadErrors.length === 0 && onUploadComplete) {
      onUploadComplete(parsedData.length)
    }
  }

  const handleClose = () => {
    setFile(null)
    setParsedData([])
    setPreviewData([])
    setErrors([])
    setStep('select')
    setProgress({ current: 0, total: 0 })
    onClose()
  }

  const handleDone = () => {
    if (onUploadComplete && step === 'done') {
      onUploadComplete(progress.current - errors.length)
    }
    handleClose()
  }

  const previewColumns = uploadConfig ? Object.entries(uploadConfig.columnMap).slice(0, 8) : []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-raised border border-border rounded-lg shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-txt-primary">
            Bulk Upload: {uploadConfig?.displayName || 'Data'}
          </h2>
          <button onClick={handleClose} className="text-txt-muted hover:text-txt-primary transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-4">
          {/* Step: Select File */}
          {step === 'select' && (
            <div className="space-y-4">
              <p className="text-txt-secondary text-sm">
                Upload an Excel file (.xlsx) to import {uploadConfig?.displayName?.toLowerCase() || 'data'} records in bulk.
                The file should match the format exported from your distillery management system.
              </p>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-accent-gold/50 hover:bg-base/30 transition-all"
              >
                <svg className="w-12 h-12 mx-auto text-txt-muted mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-txt-secondary font-medium mb-1">Click to select a file</p>
                <p className="text-txt-muted text-sm">Supports .xlsx, .xls, and .csv files</p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* Expected columns */}
              <div className="bg-base/30 rounded-lg p-4">
                <p className="text-txt-secondary text-sm font-medium mb-2">Expected columns:</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(uploadConfig?.columnMap || {}).map(([key, val]) => {
                    const colName = typeof val === 'string' ? val : val.excelColumn
                    return (
                      <span key={key} className="px-2 py-1 bg-raised border border-border rounded text-xs text-txt-muted">
                        {colName}
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step: Preview */}
          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-txt-secondary text-sm">
                  Found <span className="font-semibold text-accent-gold">{parsedData.length}</span> records.
                  Showing preview of first {Math.min(10, parsedData.length)} rows.
                </p>
                <span className="text-txt-muted text-xs bg-base px-2 py-1 rounded">
                  {file?.name}
                </span>
              </div>

              <div className="overflow-auto border border-border rounded-lg max-h-80">
                <table className="min-w-full divide-y divide-border text-xs">
                  <thead className="bg-base sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-txt-secondary">#</th>
                      {previewColumns.map(([key, val]) => (
                        <th key={key} className="px-3 py-2 text-left font-medium text-txt-secondary whitespace-nowrap">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {previewData.map((row, i) => (
                      <tr key={i} className="hover:bg-base/30">
                        <td className="px-3 py-2 text-txt-muted">{i + 1}</td>
                        {previewColumns.map(([key]) => (
                          <td key={key} className="px-3 py-2 text-txt-primary whitespace-nowrap max-w-[200px] truncate">
                            {row[key] !== null && row[key] !== undefined ? String(row[key]) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Step: Uploading */}
          {step === 'uploading' && (
            <div className="py-8 text-center space-y-4">
              <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-border border-t-accent-gold"></div>
              <p className="text-txt-secondary font-medium">
                Uploading records... {progress.current} of {progress.total}
              </p>
              <div className="w-full bg-base rounded-full h-3 overflow-hidden">
                <div
                  className="bg-accent-gold h-3 rounded-full transition-all duration-300"
                  style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Step: Done */}
          {step === 'done' && (
            <div className="py-8 text-center space-y-4">
              {errors.length === 0 ? (
                <>
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-900/30 border-2 border-green-500">
                    <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-txt-primary font-semibold text-lg">Upload Complete!</p>
                  <p className="text-txt-secondary">
                    Successfully uploaded {progress.total} {uploadConfig?.displayName?.toLowerCase() || 'records'}.
                  </p>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-900/30 border-2 border-yellow-500">
                    <svg className="w-8 h-8 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <p className="text-txt-primary font-semibold text-lg">Upload Completed with Errors</p>
                  <p className="text-txt-secondary">
                    Uploaded {progress.total - errors.length} of {progress.total} records.
                  </p>
                  <div className="text-left bg-base/30 rounded-lg p-4 max-h-40 overflow-auto">
                    {errors.map((err, i) => (
                      <p key={i} className="text-red-400 text-xs mb-1">{err}</p>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Errors (for select step) */}
          {step === 'select' && errors.length > 0 && (
            <div className="mt-4 bg-red-900/20 border border-red-500/30 rounded-lg p-3">
              {errors.map((err, i) => (
                <p key={i} className="text-red-400 text-sm">{err}</p>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          {step === 'select' && (
            <button onClick={handleClose} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-base transition-colors font-medium">
              Cancel
            </button>
          )}
          {step === 'preview' && (
            <>
              <button
                onClick={() => { setStep('select'); setFile(null); setParsedData([]); setPreviewData([]) }}
                className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-base transition-colors font-medium"
              >
                Back
              </button>
              <button
                onClick={handleUpload}
                className="px-5 py-2 btn-primary rounded transition-colors font-semibold"
              >
                Upload {parsedData.length} Records
              </button>
            </>
          )}
          {step === 'done' && (
            <button
              onClick={handleDone}
              className="px-5 py-2 btn-primary rounded transition-colors font-semibold"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default BulkUploadModal
