import React, { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import { allUploadConfigs } from '../../config/bulkUploadConfigs'
import { normalizeExcelRowKeys, postNormalizeBulkItem } from '../../utils/bulkImportNormalize'

const configEntries = Object.entries(allUploadConfigs)

// Match filename to a config by comparing against displayName
function matchFileToConfig(filename) {
  const base = filename
    .replace(/\.(xlsx|xls|csv)$/i, '')
    .replace(/\s*\(\d+\)\s*$/, '')
    .trim()

  // Expand camelCase/PascalCase into space-separated words before lowercasing
  const cleaned = base
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()

  for (const [key, config] of configEntries) {
    if (config.displayName.toLowerCase() === cleaned) {
      return key
    }
  }
  return null
}

function mapDataToModel(rows, uploadConfig, authUser, userId) {
  const { columnMap, tableName } = uploadConfig
  return rows.map((row) => {
    const item = { id: crypto.randomUUID() }

    for (const [dbField, mapping] of Object.entries(columnMap)) {
      const { excelColumn, type, defaultValue } = typeof mapping === 'string'
        ? { excelColumn: mapping, type: 'string', defaultValue: null }
        : mapping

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

    item.user = authUser?.email || authUser?.name || userId || ''
    item.userEmail = authUser?.email || ''
    item.createdAt = new Date().toISOString()
    item.uploadedVia = 'bulk_upload'

    postNormalizeBulkItem(tableName, item)
    return item
  })
}

function BulkUploadAll() {
  const userId = useUserId()
  const { user: authUser } = useAuth()
  const fileInputRef = useRef(null)
  const [fileQueue, setFileQueue] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [expandedErrors, setExpandedErrors] = useState(new Set())

  const handleFilesSelected = (files) => {
    const newEntries = Array.from(files).map((file) => {
      const matchedKey = matchFileToConfig(file.name)
      return {
        id: crypto.randomUUID(),
        file,
        configKey: matchedKey,
        recordCount: null,
        parsedData: null,
        status: 'pending', // pending | parsing | ready | uploading | done | error
        uploaded: 0,
        error: null,
      }
    })

    setFileQueue((prev) => [...prev, ...newEntries])

    // Parse each file immediately
    newEntries.forEach((entry) => {
      if (entry.configKey) {
        parseFileEntry(entry.id, entry.file, entry.configKey)
      }
    })
  }

  const parseFileEntry = (entryId, file, configKey) => {
    const config = allUploadConfigs[configKey]
    if (!config) return

    setFileQueue((prev) => prev.map(e => e.id === entryId ? { ...e, status: 'parsing' } : e))

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null }).map(normalizeExcelRowKeys)
        const mapped = mapDataToModel(jsonData, config, authUser, userId)

        setFileQueue((prev) => prev.map(e => e.id === entryId ? {
          ...e,
          status: 'ready',
          recordCount: mapped.length,
          parsedData: mapped,
        } : e))
      } catch (err) {
        setFileQueue((prev) => prev.map(e => e.id === entryId ? {
          ...e,
          status: 'error',
          error: 'Failed to parse file: ' + err.message,
        } : e))
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleConfigChange = (entryId, newConfigKey) => {
    setFileQueue((prev) => {
      const entry = prev.find(e => e.id === entryId)
      if (!entry) return prev

      const updated = prev.map(e => e.id === entryId ? {
        ...e,
        configKey: newConfigKey,
        status: 'pending',
        recordCount: null,
        parsedData: null,
        error: null,
      } : e)

      // Re-parse with new config
      if (newConfigKey) {
        setTimeout(() => parseFileEntry(entryId, entry.file, newConfigKey), 0)
      }

      return updated
    })
  }

  const removeFile = (entryId) => {
    setFileQueue((prev) => prev.filter(e => e.id !== entryId))
  }

  const handleUploadAll = async () => {
    if (!userId) {
      alert('You must be signed in to upload data.')
      return
    }

    const readyFiles = fileQueue.filter(e => e.status === 'ready' && e.parsedData && e.configKey)
    if (readyFiles.length === 0) return

    const tableNames = [...new Set(readyFiles.map(e => allUploadConfigs[e.configKey]?.displayName).filter(Boolean))]
    const confirmed = window.confirm(
      `This will REPLACE all of your existing records in the following table${tableNames.length !== 1 ? 's' : ''}:\n\n` +
      tableNames.map(n => `  • ${n}`).join('\n') +
      `\n\nAll prior rows you own in these tables will be permanently deleted before the new data is imported. Other users' data is not affected.\n\nContinue?`
    )
    if (!confirmed) return

    setUploading(true)

    for (const entry of readyFiles) {
      const config = allUploadConfigs[entry.configKey]
      if (!config) continue

      // Wipe the user's existing rows in this table first
      setFileQueue((prev) => prev.map(e => e.id === entry.id ? { ...e, status: 'wiping', uploaded: 0, wipedCount: 0 } : e))
      let wipedCount = 0
      try {
        wipedCount = await dynamoDBService.deleteAllByOwner(config.tableName, userId, (n) => {
          setFileQueue((prev) => prev.map(e => e.id === entry.id ? { ...e, wipedCount: n } : e))
        })
      } catch (err) {
        setFileQueue((prev) => prev.map(e => e.id === entry.id ? {
          ...e,
          status: 'error',
          error: 'Failed to clear existing records: ' + err.message,
        } : e))
        continue
      }

      setFileQueue((prev) => prev.map(e => e.id === entry.id ? { ...e, status: 'uploading', uploaded: 0, wipedCount } : e))

      let uploaded = 0
      let errors = []

      for (let i = 0; i < entry.parsedData.length; i++) {
        try {
          await dynamoDBService.putItem(config.tableName, entry.parsedData[i], userId)
          uploaded++
        } catch (err) {
          errors.push(`Row ${i + 1}: ${err.message}`)
        }
        setFileQueue((prev) => prev.map(e => e.id === entry.id ? { ...e, uploaded: i + 1 } : e))
      }

      setFileQueue((prev) => prev.map(e => e.id === entry.id ? {
        ...e,
        status: errors.length > 0 ? 'error' : 'done',
        uploaded,
        wipedCount,
        error: errors.length > 0 ? `${errors.length} errors (${uploaded} succeeded)` : null,
        errorDetails: errors,
      } : e))
    }

    setUploading(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files)
    }
  }

  const toggleErrors = (entryId) => {
    setExpandedErrors((prev) => {
      const next = new Set(prev)
      if (next.has(entryId)) next.delete(entryId)
      else next.add(entryId)
      return next
    })
  }

  const readyCount = fileQueue.filter(e => e.status === 'ready').length
  const doneCount = fileQueue.filter(e => e.status === 'done').length
  const totalRecords = fileQueue.filter(e => e.status === 'done').reduce((sum, e) => sum + (e.uploaded || 0), 0)

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex-shrink-0 mb-6">
        <span className="text-caption text-accent-gold uppercase tracking-widest">
          Administrator
        </span>
        <h1 className="text-title text-txt-primary mt-1">Bulk Upload All</h1>
        <p className="text-sm text-txt-muted mt-2">
          Select all your Excel files at once. Files are automatically matched to the correct data type by filename.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex-shrink-0 border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all mb-6 ${
          dragOver
            ? 'border-accent-gold bg-accent-gold/10'
            : 'border-border hover:border-accent-gold/50 hover:bg-base/30'
        }`}
      >
        <svg className="w-10 h-10 mx-auto text-txt-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-txt-secondary font-medium mb-1">
          Drop all your Excel files here, or click to browse
        </p>
        <p className="text-txt-muted text-sm">
          Supports .xlsx, .xls, and .csv — select multiple files at once
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        multiple
        onChange={(e) => { handleFilesSelected(e.target.files); e.target.value = '' }}
        className="hidden"
      />

      {/* File Queue */}
      {fileQueue.length > 0 && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Action Bar */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-txt-secondary">
              {fileQueue.length} file{fileQueue.length !== 1 ? 's' : ''} selected
              {readyCount > 0 && <span className="text-accent-gold ml-2">({readyCount} ready to upload)</span>}
            </span>
            <div className="flex gap-3">
              <button
                onClick={() => setFileQueue([])}
                disabled={uploading}
                className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded-card hover:bg-base/30 transition-colors text-sm font-medium disabled:opacity-50"
              >
                Clear All
              </button>
              <button
                onClick={handleUploadAll}
                disabled={uploading || readyCount === 0}
                className="px-5 py-2 bg-accent-gold text-black rounded-card hover:bg-accent-gold-light transition-colors text-sm font-bold disabled:opacity-50 flex items-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>Upload All ({readyCount} files)</>
                )}
              </button>
            </div>
          </div>

          {/* File List */}
          <div className="flex-1 overflow-auto border border-border rounded-lg bg-raised">
            <table className="w-full">
              <thead className="bg-base/50 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">File</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Data Type</th>
                  <th className="px-4 py-2.5 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Records</th>
                  <th className="px-4 py-2.5 text-center text-xs font-medium text-txt-secondary uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2.5 text-center text-xs font-medium text-txt-secondary uppercase tracking-wider w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {fileQueue.map((entry) => {
                  const hasErrors = entry.status === 'error' && entry.errorDetails && entry.errorDetails.length > 0
                  const isExpanded = expandedErrors.has(entry.id)
                  return (
                    <React.Fragment key={entry.id}>
                      <tr
                        className={`hover:bg-base/20 ${hasErrors ? 'cursor-pointer' : ''}`}
                        onClick={hasErrors ? () => toggleErrors(entry.id) : undefined}
                      >
                        <td className="px-4 py-3 text-sm text-txt-primary">
                          <div className="flex items-center gap-2">
                            {hasErrors && (
                              <svg className={`w-3.5 h-3.5 text-red-400 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            )}
                            <svg className="w-4 h-4 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span className="truncate">{entry.file.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {entry.status === 'done' ? (
                            <span className="text-sm text-green-400 font-medium">
                              {allUploadConfigs[entry.configKey]?.displayName}
                            </span>
                          ) : (
                            <select
                              value={entry.configKey || ''}
                              onChange={(e) => { e.stopPropagation(); handleConfigChange(entry.id, e.target.value || null) }}
                              onClick={(e) => e.stopPropagation()}
                              disabled={uploading || entry.status === 'uploading'}
                              className="bg-base border border-border rounded text-sm text-txt-primary px-2 py-1 w-full max-w-[200px] focus:outline-none focus:border-accent-gold/50"
                            >
                              <option value="">-- Select type --</option>
                              {configEntries.map(([key, config]) => (
                                <option key={key} value={key}>{config.displayName}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-sm">
                          {entry.status === 'parsing' && (
                            <span className="text-txt-muted">Parsing...</span>
                          )}
                          {entry.status === 'ready' && (
                            <span className="text-accent-gold font-medium">{entry.recordCount}</span>
                          )}
                          {entry.status === 'wiping' && (
                            <span className="text-txt-muted">Clearing {entry.wipedCount || 0}...</span>
                          )}
                          {entry.status === 'uploading' && (
                            <span className="text-txt-secondary">{entry.uploaded} / {entry.recordCount}</span>
                          )}
                          {entry.status === 'done' && (
                            <span className="text-green-400 font-medium">{entry.uploaded}</span>
                          )}
                          {entry.status === 'error' && (
                            <span className="text-red-400 text-xs">{entry.error}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {entry.status === 'pending' && !entry.configKey && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-yellow-900/30 text-yellow-400 border border-yellow-500/30">
                              Unmatched
                            </span>
                          )}
                          {entry.status === 'pending' && entry.configKey && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-base text-txt-muted border border-border">
                              Pending
                            </span>
                          )}
                          {entry.status === 'parsing' && (
                            <div className="w-4 h-4 mx-auto border-2 border-border border-t-accent-gold rounded-full animate-spin" />
                          )}
                          {entry.status === 'ready' && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-accent-gold/10 text-accent-gold border border-accent-gold/30">
                              Ready
                            </span>
                          )}
                          {entry.status === 'wiping' && (
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-border border-t-red-400 rounded-full animate-spin" />
                              <span className="text-[10px] text-red-400">Wiping</span>
                            </div>
                          )}
                          {entry.status === 'uploading' && (
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-border border-t-accent-gold rounded-full animate-spin" />
                              <span className="text-[10px] text-txt-muted">
                                {entry.recordCount ? Math.round((entry.uploaded / entry.recordCount) * 100) : 0}%
                              </span>
                            </div>
                          )}
                          {entry.status === 'done' && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-green-900/30 text-green-400 border border-green-500/30">
                              Done
                            </span>
                          )}
                          {entry.status === 'error' && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-red-900/30 text-red-400 border border-red-500/30">
                              {isExpanded ? 'Hide' : 'View'} Errors
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center w-10">
                          {entry.status !== 'uploading' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); removeFile(entry.id) }}
                              disabled={uploading}
                              className="text-txt-muted hover:text-red-400 transition-colors disabled:opacity-50"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </td>
                      </tr>
                      {/* Expanded error details */}
                      {hasErrors && isExpanded && (
                        <tr>
                          <td colSpan="5" className="p-0">
                            <div className="bg-red-900/5 border-t border-red-500/10 px-4 py-3">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-red-400">
                                  {entry.errorDetails.length} error{entry.errorDetails.length !== 1 ? 's' : ''} — {entry.uploaded} of {entry.recordCount} records uploaded successfully
                                </span>
                                <button
                                  onClick={() => {
                                    const text = entry.errorDetails.join('\n')
                                    navigator.clipboard.writeText(text).catch(() => {})
                                  }}
                                  className="text-[10px] text-txt-muted hover:text-txt-secondary transition-colors px-2 py-0.5 border border-border rounded"
                                >
                                  Copy All
                                </button>
                              </div>
                              <div className="max-h-48 overflow-auto rounded border border-red-500/10 bg-base/30">
                                {entry.errorDetails.map((err, i) => (
                                  <div key={i} className={`px-3 py-1.5 text-xs text-red-300 font-mono ${i > 0 ? 'border-t border-red-500/5' : ''}`}>
                                    {err}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          {doneCount > 0 && (
            <div className="flex-shrink-0 mt-4 p-4 bg-green-900/10 border border-green-500/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-semibold text-green-400">
                  Upload Complete: {totalRecords} total records across {doneCount} file{doneCount !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                {fileQueue.filter(e => e.status === 'done').map((entry) => (
                  <span key={entry.id} className="text-xs text-txt-secondary">
                    {allUploadConfigs[entry.configKey]?.displayName}: <span className="text-green-400 font-medium">{entry.uploaded}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {fileQueue.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-txt-muted text-sm">
              No files selected yet. Use the drop zone above to get started.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {configEntries.map(([key, config]) => (
                <span key={key} className="px-2 py-1 bg-raised border border-border rounded text-[10px] text-txt-muted">
                  {config.displayName}
                </span>
              ))}
            </div>
            <p className="text-txt-muted text-xs mt-3">
              Supported file types shown above — name your files to match for auto-detection
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default BulkUploadAll
