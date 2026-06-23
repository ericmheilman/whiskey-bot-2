import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function FilteringLog() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [filterLogs, setFilterLogs] = useState([])
  const [tanks, setTanks] = useState([])
  const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sortColumn, setSortColumn] = useState(null)
  const [sortDirection, setSortDirection] = useState('asc')

  // Load filter logs, tanks, and internal spirit types from DynamoDB
  useEffect(() => {
    if (userId) {
      loadFilterLogs()
      loadTanks()
      loadInternalSpiritTypes()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadFilterLogs()
          loadTanks()
          loadInternalSpiritTypes()
        } else {
          setLoading(false)
          setError('You must be signed in to load filter logs.')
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

  const loadFilterLogs = async () => {
    if (!userId) {
      setError('You must be signed in to load filter logs.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load filter logs - could be from filter_logs or filtering_logs table
      const items = await dynamoDBService.scanTable('filter_logs', userId).catch(() => [])
      if (items.length === 0) {
        const altItems = await dynamoDBService.scanTable('filtering_logs', userId).catch(() => [])
        items.push(...altItems)
      }
      // Sort by timestamp (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.timestamp || a.date || a.createdAt || 0)
        const dateB = new Date(b.timestamp || b.date || b.createdAt || 0)
        return dateB - dateA
      })
      setFilterLogs(items)
    } catch (err) {
      console.error('Error loading filter logs:', err)
      setError(err.message)
      setFilterLogs([])
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete filter logs.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this filter log entry?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('filter_logs', { id }, userId)
      loadFilterLogs()
    } catch (err) {
      console.error('Error deleting filter log:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleDetails = (log) => {
    // TODO: Navigate to details page with log data
    console.log('View details for log:', log)
  }

  // Apply sorting
  let sortedLogs = [...filterLogs]
  if (sortColumn) {
    sortedLogs.sort((a, b) => {
      let aVal, bVal
      switch (sortColumn) {
        case 'logNumber':
          aVal = a.logNumber || a.id?.substring(0, 6) || ''
          bVal = b.logNumber || b.id?.substring(0, 6) || ''
          break
        case 'timestamp':
          aVal = new Date(a.timestamp || a.date || a.createdAt || 0)
          bVal = new Date(b.timestamp || b.date || b.createdAt || 0)
          break
        default:
          return 0
      }
      
      if (typeof aVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      } else {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
      }
    })
  }

  const totalItems = sortedLogs.length
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = sortedLogs.slice(startIndex, endIndex)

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

  return (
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
            Filter Spirits Log
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('filtering-log.csv', filterLogs)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-bold btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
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
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[10%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Comm...</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('commands')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('commands')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>L</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('logNumber')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('logNumber')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Timestamp</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Account</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Source Tank</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Destination Tank</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center justify-end gap-1">
                    <span>PGs Fil...</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center justify-end gap-1">
                    <span>PGs L...</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center gap-1">
                    <span>Internal Spirit Ty...</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center justify-end gap-1">
                    <span>Labor Ho...</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <div className="flex items-center justify-end gap-1">
                    <span>Total Value</span>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors ml-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <span>File Archive</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading filter logs...</div>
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
                currentItems.map((log) => {
                  const logNumber = log.logNumber || log.id?.substring(0, 6) || '—'
                  const timestamp = formatDateTime(log.timestamp || log.date || log.createdAt)
                  const account = log.account || '—'
                  const sourceTank = getTankName(log.sourceTankId || log.sourceTank)
                  const destinationTank = getTankName(log.destinationTankId || log.destinationTank)
                  const pgsFiltered = formatNumber(log.pureGallonsFiltered || log.pgsFiltered || 0, 2)
                  const pgsLoss = formatNumber(log.pureGallonsLoss || log.pgsLoss || 0, 2)
                  const internalSpiritType = getInternalSpiritTypeName(log.internalSpiritType || log.spiritType)
                  const laborHours = formatNumber(log.laborHours || 0, 2)
                  const totalValue = formatCurrency(log.totalValue || log.value || 0)

                  return (
                    <tr key={log.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDetails(log)}
                            className="text-accent-gold hover:text-accent-gold-light transition-colors"
                            title="Details"
                          >
                            Details
                          </button>
                          <span className="text-txt-muted">|</span>
                          <button
                            onClick={() => handleDelete(log.id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                            title="Delete"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={logNumber}>{logNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={timestamp}>{timestamp}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={account}>{account}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={sourceTank}>{sourceTank}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={destinationTank}>{destinationTank}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pgsFiltered}>{pgsFiltered}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pgsLoss}>{pgsLoss}</div>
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
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <select className="bg-raised border border-border rounded text-txt-primary text-[11px] px-1 py-0.5 w-full">
                          <option>Select Option</option>
                        </select>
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
            <span className="text-txt-secondary px-4">
              Page <span className="font-semibold text-accent-gold">{currentPage || 0}</span> of <span className="font-semibold text-accent-gold">{totalPages || 0}</span>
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
          </div>

          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            {totalItems === 0 ? (
              <span className="text-txt-secondary">No items to display</span>
            ) : (
              <span className="text-txt-secondary">
                {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FilteringLog
