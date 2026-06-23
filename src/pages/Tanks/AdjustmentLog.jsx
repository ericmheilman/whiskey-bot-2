import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import BulkUploadModal from '../../components/BulkUploadModal'
import { tankAdjustmentsConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function AdjustmentLog() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [adjustments, setAdjustments] = useState([])
  const [tanks, setTanks] = useState([])
  const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [overviewItem, setOverviewItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  // Load adjustments, tanks, and internal spirit types from DynamoDB
  useEffect(() => {
    if (userId) {
      loadAdjustments()
      loadTanks()
      loadInternalSpiritTypes()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadAdjustments()
          loadTanks()
          loadInternalSpiritTypes()
        } else {
          setLoading(false)
          setError('You must be signed in to load adjustments.')
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [userId])

  const loadTanks = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
      setTanks(items)
    } catch (err) {
      console.error('Error loading tanks:', err)
    }
  }

  const loadInternalSpiritTypes = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => [])
      setInternalSpiritTypes(items)
    } catch (err) {
      console.error('Error loading internal spirit types:', err)
    }
  }

  const loadAdjustments = async () => {
    if (!userId) {
      setError('You must be signed in to load adjustments.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load adjustments - could be from tank_adjustments or adjustment_logs table
      const items = await dynamoDBService.scanTable('tank_adjustments', userId).catch(() => [])
      if (items.length === 0) {
        const altItems = await dynamoDBService.scanTable('adjustment_logs', userId).catch(() => [])
        items.push(...altItems)
      }
      // Sort by date (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.date || a.timestamp || a.createdAt || 0)
        const dateB = new Date(b.date || b.timestamp || b.createdAt || 0)
        return dateB - dateA
      })
      setAdjustments(items)
    } catch (err) {
      console.error('Error loading adjustments:', err)
      setError(err.message)
      setAdjustments([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete adjustments.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this adjustment?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('tank_adjustments', { id }, userId)
      loadAdjustments()
    } catch (err) {
      console.error('Error deleting adjustment:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleOverview = (item) => {
    if (item) setOverviewItem(item)
  }

  const handleEditItem = (item) => {
    if (item) setEditItem(item)
  }

  const totalItems = adjustments.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = adjustments.slice(startIndex, endIndex)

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

  const getTankName = (tankId) => {
    if (!tankId) return '—'
    const tank = tanks.find(t => t.id === tankId)
    return tank?.name || tankId || '—'
  }

  const getInternalSpiritTypeName = (typeId) => {
    if (!typeId) return '—'
    const type = internalSpiritTypes.find(t => t.id === typeId || t.internalSpiritType === typeId)
    return type?.internalSpiritType || type?.name || typeId || '—'
  }

  // Calculate net PG adjustment
  const calculateNetPGAdjustment = (originalPG, finalPG) => {
    const original = parseFloat(originalPG) || 0
    const final = parseFloat(finalPG) || 0
    return final - original
  }

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = []
    const maxVisible = 10
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let endPage = Math.min(totalPages, startPage + maxVisible - 1)
    
    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1)
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }
    return pages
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
            Tank Adjustment Log
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('tank-adjustments.csv', adjustments)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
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
              <col className="w-[6%]" />
              <col className="w-[4%]" />
              <col className="w-[9%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[10%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[8%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Commands
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  L#
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Date / Time
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Account
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Tank
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Internal Spirit Type
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Original PG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Original PF
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Final PG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Final PF
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Net PG Adjus..
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading adjustments...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((adjustment) => {
                  const logNumber = adjustment.logNumber || adjustment.id?.substring(0, 6) || '—'
                  const dateTime = formatDateTime(adjustment.date || adjustment.timestamp || adjustment.createdAt)
                  const account = adjustment.account || '—'
                  const tank = getTankName(adjustment.tankId || adjustment.tank)
                  const internalSpiritType = getInternalSpiritTypeName(adjustment.internalSpiritType || adjustment.spiritType)
                  const originalPG = formatNumber(adjustment.originalPG || adjustment.originalPureGallons || 0, 2)
                  const originalPF = formatNumber(adjustment.originalPF || adjustment.originalProofGallons || 0, 1)
                  const finalPG = formatNumber(adjustment.finalPG || adjustment.finalPureGallons || 0, 2)
                  const finalPF = formatNumber(adjustment.finalPF || adjustment.finalProofGallons || 0, 1)
                  const netPGAdjustment = calculateNetPGAdjustment(
                    adjustment.originalPG || adjustment.originalPureGallons || 0,
                    adjustment.finalPG || adjustment.finalPureGallons || 0
                  )
                  const netPGAdjustmentFormatted = formatNumber(netPGAdjustment, 2)
                  const notes = adjustment.notes || '—'

                  return (
                    <tr key={adjustment.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(adjustment.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleEditItem(adjustment)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleOverview(adjustment)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={logNumber}>{logNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={dateTime}>{dateTime}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={account}>{account}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={tank}>{tank}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={internalSpiritType}>{internalSpiritType}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={originalPG}>{originalPG}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={originalPF}>{originalPF}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={finalPG}>{finalPG}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={finalPF}>{finalPF}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className={`truncate text-right ${netPGAdjustment < 0 ? 'text-red-400' : ''}`} title={netPGAdjustmentFormatted}>
                          {netPGAdjustmentFormatted}
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={notes}>{notes}</div>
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
            {getPageNumbers().map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => handlePageChange(pageNum)}
                className={`px-3 py-2 rounded-button transition-colors duration-150 font-medium ${
                  currentPage === pageNum
                    ? 'bg-accent-gold text-txt-primary'
                    : 'bg-raised text-txt-secondary hover:bg-base/30'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <span className="text-txt-secondary px-4">
              Page <span className="font-semibold text-accent-gold">{currentPage}</span> of <span className="font-semibold text-accent-gold">{totalPages || 1}</span>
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
              {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
            </span>
          </div>
        </div>
      </div>
    </div>
 
 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadAdjustments() }}
  uploadConfig={tankAdjustmentsConfig}
 />
 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={tankAdjustmentsConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={tankAdjustmentsConfig} onSaveComplete={() => { setEditItem(null); loadAdjustments() }} />
 </>
 )
}

export default AdjustmentLog
