import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import BulkUploadModal from '../../components/BulkUploadModal'
import { tankMovesConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function TankMoveLog() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [tankMoves, setTankMoves] = useState([])
  const [tanks, setTanks] = useState([])
  const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [overviewItem, setOverviewItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  // Load tank moves, tanks, and internal spirit types from DynamoDB
  useEffect(() => {
    if (userId) {
      loadTankMoves()
      loadTanks()
      loadInternalSpiritTypes()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadTankMoves()
          loadTanks()
          loadInternalSpiritTypes()
        } else {
          setLoading(false)
          setError('You must be signed in to load tank moves.')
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

  const loadTankMoves = async () => {
    if (!userId) {
      setError('You must be signed in to load tank moves.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load tank moves - could be from tank_moves table
      const items = await dynamoDBService.scanTable('tank_moves', userId).catch(() => [])
      // If no tank_moves table, try alternative table names
      if (items.length === 0) {
        const altItems = await dynamoDBService.scanTable('tank_move_logs', userId).catch(() => [])
        items.push(...altItems)
      }
      // Sort by date (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.date || a.moveDate || a.timestamp || a.createdAt || 0)
        const dateB = new Date(b.date || b.moveDate || b.timestamp || b.createdAt || 0)
        return dateB - dateA
      })
      setTankMoves(items)
    } catch (err) {
      console.error('Error loading tank moves:', err)
      setError(err.message)
      setTankMoves([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete tank moves.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this tank move?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('tank_moves', { id }, userId)
      loadTankMoves()
    } catch (err) {
      console.error('Error deleting tank move:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleOverview = (item) => {
    if (item) setOverviewItem(item)
  }

  const handleEditItem = (item) => {
    if (item) setEditItem(item)
  }

  const totalItems = tankMoves.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = tankMoves.slice(startIndex, endIndex)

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
            Tank Move Log
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('tank-moves.csv', tankMoves)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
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
              <col className="w-[8%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[7%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[10%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[3%]" />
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
                  Date
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Destination Acc..
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Source Account
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Source Tank
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Destination Tank
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  PG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  WG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  PF
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Internal Spirit Ty..
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Labor Ho..
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Total Value
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-center text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="14" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading tank moves...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="14" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="14" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((move) => {
                  const logNumber = move.logNumber || move.id?.substring(0, 6) || '—'
                  const date = formatDateTime(move.date || move.moveDate || move.timestamp || move.createdAt)
                  const destinationAccount = move.destinationAccount || '—'
                  const sourceAccount = move.sourceAccount || '—'
                  const sourceTank = getTankName(move.sourceTankId || move.sourceTank)
                  const destinationTank = getTankName(move.destinationTankId || move.destinationTank)
                  const pg = formatNumber(move.pureGallons || move.pg, 2)
                  const wg = formatNumber(move.weightGallons || move.wg, 2)
                  const pf = formatNumber(move.proofGallons || move.pf, 1)
                  const internalSpiritType = getInternalSpiritTypeName(move.internalSpiritType || move.spiritType)
                  const laborHours = formatNumber(move.laborHours || 0, 2)
                  const totalValue = formatCurrency(move.totalValue || move.value || 0)
                  const indicator = move.indicator || 'm'

                  return (
                    <tr key={move.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(move.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleEditItem(move)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleOverview(move)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={logNumber}>{logNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={date}>{date}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={destinationAccount}>{destinationAccount}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={sourceAccount}>{sourceAccount}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={sourceTank}>{sourceTank}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={destinationTank}>{destinationTank}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pg}>{pg}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={wg}>{wg}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pf}>{pf}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={internalSpiritType}>{internalSpiritType}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={laborHours}>{laborHours}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalValue}>{totalValue}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-center">
                        <div className="truncate text-center" title={indicator}>{indicator}</div>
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
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &lt;
            </button>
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
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &gt;
            </button>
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
  onUploadComplete={() => { setShowBulkUpload(false); loadTankMoves() }}
  uploadConfig={tankMovesConfig}
 />
 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={tankMovesConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={tankMovesConfig} onSaveComplete={() => { setEditItem(null); loadTankMoves() }} />
 </>
 )
}

export default TankMoveLog
