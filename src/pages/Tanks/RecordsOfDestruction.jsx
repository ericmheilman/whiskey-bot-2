import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import BulkUploadModal from '../../components/BulkUploadModal'
import { destructionLogsConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function RecordsOfDestruction() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [overviewItem, setOverviewItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  // Load records of destruction from DynamoDB
  useEffect(() => {
    if (userId) {
      loadRecords()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadRecords()
        } else {
          setLoading(false)
          setError('You must be signed in to load records of destruction.')
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [userId])

  const loadRecords = async () => {
    if (!userId) {
      setError('You must be signed in to load records of destruction.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load records - could be from records_of_destruction or destruction_records table
      const items = await dynamoDBService.scanTable('records_of_destruction', userId).catch(() => [])
      if (items.length === 0) {
        const altItems = await dynamoDBService.scanTable('destruction_records', userId).catch(() => [])
        items.push(...altItems)
      }
      // Sort by date (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.date || a.timestamp || a.createdAt || 0)
        const dateB = new Date(b.date || b.timestamp || b.createdAt || 0)
        return dateB - dateA
      })
      setRecords(items)
    } catch (err) {
      console.error('Error loading records of destruction:', err)
      setError(err.message)
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete records of destruction.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this record of destruction?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('records_of_destruction', { id }, userId)
      loadRecords()
    } catch (err) {
      console.error('Error deleting record:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleOverview = (item) => {
    if (item) setOverviewItem(item)
  }

  const handleEditItem = (item) => {
    if (item) setEditItem(item)
  }

  const handleViewPDF = (record) => {
    // TODO: Open PDF view for record
    console.log('View PDF for record:', record)
  }

  const handleAddRecord = () => {
    // TODO: Navigate to add record page
    console.log('Add new record of destruction')
  }

  const totalItems = records.length
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = records.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const formatNumber = (num, decimals = 2) => {
    if (num === '' || num === null || num === undefined) return '0.00'
    const value = typeof num === 'number' ? num : parseFloat(num) || 0
    return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  }

  const formatCurrency = (num) => {
    if (num === '' || num === null || num === undefined) return '$0.00'
    return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
  }

  const formatDateTime = (dateString) => {
    if (!dateString) return '—'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '—'
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const year = date.getFullYear()
      let hours = date.getHours()
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      const ampm = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12
      hours = hours ? hours : 12
      const hoursStr = String(hours).padStart(2, '0')
      return `${month}-${day}-${year} ${hoursStr}:${minutes}:${seconds} ${ampm}`
    } catch {
      return '—'
    }
  }

  const getUserDisplay = (userEmail) => {
    if (!userEmail) return '—'
    // Truncate long emails
    if (userEmail.length > 20) {
      return userEmail.substring(0, 20) + '..'
    }
    return userEmail
  }

  return (
    <>
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Tanks
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-title text-txt-primary">
            Records of Destruction
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('records-of-destruction.csv', records)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
 Export CSV
</button>
<button onClick={() => setShowBulkUpload(true)} className="px-4 py-2 bg-accent-gold/10 border border-accent-gold/30 text-accent-gold rounded-card hover:bg-accent-gold/20 hover:border-accent-gold/50 transition-colors duration-150 font-semibold text-sm flex items-center gap-2">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l4 4m0 0l4-4m-4 4V4" /></svg>
 Bulk Upload
</button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
        <div className="flex-1 overflow-auto">
          <table className="table-fixed w-full divide-y divide-border-subtle">
            <colgroup>
              <col className="w-[8%]" />
              <col className="w-[8%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[25%]" />
              <col className="w-[6%]" />
              <col className="w-[7%]" />
              <col className="w-[12%]" />
              <col className="w-[6%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Commands</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Date</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Type</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Total...</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Summary</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Labor Hours</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Total Value</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>User</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>File Arc</span>
                    <div className="flex flex-col">
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button className="text-txt-muted hover:text-accent-gold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading records...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((record) => {
                  const date = formatDateTime(record.date || record.timestamp || record.createdAt)
                  const type = record.type || '—'
                  const total = formatNumber(record.total || record.totalPG || 0, 2)
                  const summary = record.summary || '—'
                  const laborHours = record.laborHours ? formatNumber(record.laborHours, 2) : '—'
                  const totalValue = formatCurrency(record.totalValue || record.value || 0)
                  const user = getUserDisplay(record.user || record.userEmail || record.createdBy)

                  return (
                    <tr key={record.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(record.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleEditItem(record)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleOverview(record)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={date}>{date}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={type}>{type}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={total}>{total}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={summary}>{summary}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={laborHours}>{laborHours}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={totalValue}>{totalValue}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={record.user || record.userEmail || record.createdBy || '—'}>{user}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <button className="bg-raised border border-border rounded text-txt-primary text-[11px] px-2 py-1 hover:bg-base/30 transition-colors">
                          Select
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-6 bg-raised border-t border-border">
          <div className="flex items-center gap-2 mb-4 sm:mb-0">
            <button
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &lt;&lt;
            </button>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &lt;
            </button>
            <button
              onClick={() => handlePageChange(currentPage)}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium bg-accent-gold text-txt-primary"
            >
              {currentPage}
            </button>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &gt;
            </button>
            <button
              onClick={() => handlePageChange(totalPages)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &gt;&gt;
            </button>
            <span className="text-txt-secondary px-4">
              Page <span className="font-semibold text-accent-gold">{currentPage}</span> of <span className="font-semibold text-accent-gold">{totalPages}</span>
            </span>
            <select
              value={itemsPerPage}
              onChange={handleItemsPerPageChange}
              className="ml-4 bg-raised border border-border rounded-button text-txt-primary py-1.5 px-3 cursor-pointer"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
            <span className="text-txt-secondary ml-2">items per page</span>
          </div>

          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            <span className="text-txt-secondary">
              {startIndex + 1} - {Math.min(endIndex, totalItems)} of {totalItems} items
            </span>
          </div>
        </div>
      </div>
    </div>
 
 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadRecords() }}
  uploadConfig={destructionLogsConfig}
 />
 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={destructionLogsConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={destructionLogsConfig} onSaveComplete={() => { setEditItem(null); loadRecords() }} />
 </>
 )
}

export default RecordsOfDestruction
