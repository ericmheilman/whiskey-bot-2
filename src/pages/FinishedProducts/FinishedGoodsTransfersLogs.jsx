import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function FinishedGoodsTransfersLogs() {
  const navigate = useNavigate()
  const userId = useUserId()
  const { user: authUser } = useAuth()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [transfers, setTransfers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load transfers and warehouses from DynamoDB
  useEffect(() => {
    if (userId) {
      loadTransfers()
      loadWarehouses()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadTransfers()
          loadWarehouses()
        } else {
          setLoading(false)
          setError('You must be signed in to load transfers.')
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [userId])

  const loadWarehouses = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('warehouses', userId).catch(() => [])
      setWarehouses(items)
    } catch (err) {
      console.error('Error loading warehouses:', err)
    }
  }

  const loadTransfers = async () => {
    if (!userId) {
      setError('You must be signed in to load transfers.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      const items = await dynamoDBService.scanTable('finished_goods_transfers', userId).catch(() => [])
      // Sort by timestamp (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.transactionDate || a.createdAt || 0)
        const dateB = new Date(b.transactionDate || b.createdAt || 0)
        return dateB - dateA
      })
      setTransfers(items)
    } catch (err) {
      console.error('Error loading transfers:', err)
      setError(err.message)
      setTransfers([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete transfers.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this transfer?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('finished_goods_transfers', { id }, userId)
      loadTransfers()
    } catch (err) {
      console.error('Error deleting transfer:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleEdit = (transfer) => {
    // TODO: Navigate to edit page with transfer data
    console.log('Edit transfer:', transfer)
  }

  const handleDetails = (transfer) => {
    // TODO: Navigate to details page
    console.log('View details for transfer:', transfer)
  }

  const totalItems = transfers.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = transfers.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const formatNumber = (num) => {
    if (num === '' || num === null || num === undefined) return '0'
    return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : num
  }

  const formatCurrency = (num) => {
    if (num === '' || num === null || num === undefined) return '$0.00'
    return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
  }

  const getUserDisplay = (logUser) => {
    if (!logUser) return '—'
    if (logUser.includes('@')) return logUser
    if (authUser?.sub && logUser === authUser.sub) {
      return authUser.email || 'Current User'
    }
    if (typeof logUser === 'string' && logUser.length === 36 && logUser.includes('-')) {
      const parts = logUser.split('-')
      if (parts.length === 5) {
        const isHex = parts.every(part => {
          if (part.length === 0) return false
          for (let i = 0; i < part.length; i++) {
            const char = part[i].toLowerCase()
            if (!((char >= '0' && char <= '9') || (char >= 'a' && char <= 'f'))) {
              return false
            }
          }
          return true
        })
        if (isHex) {
          return '—'
        }
      }
    }
    return logUser
  }

  const getWarehouseName = (warehouseId) => {
    if (!warehouseId) return '—'
    const warehouse = warehouses.find(w => w.id === warehouseId)
    return warehouse?.name || '—'
  }

  const calculateTotalCases = (products) => {
    if (!products || !Array.isArray(products)) return 0
    return products.reduce((sum, p) => sum + (parseFloat(p.casesToTransfer) || 0), 0)
  }

  const calculateTotalBottles = (products) => {
    if (!products || !Array.isArray(products)) return 0
    return products.reduce((sum, p) => sum + (parseFloat(p.bottlesToTransfer) || 0), 0)
  }

  const calculateTotalPackages = (products) => {
    // Packages might be the same as cases/mixed packs
    return calculateTotalCases(products)
  }

  const calculateTotalValue = (products) => {
    // TODO: Calculate actual value if available in product data
    return 0
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Finished Products
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-title text-txt-primary">
            Finished Goods Transfers Log
          </h1>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => navigate('/finished-products/new-finished-goods-transfers')}
              className="px-5 py-2.5 btn-primary rounded-card transition-colors duration-150 font-semibold flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Finished Goods Transfer
            </button>
            <button className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold flex items-center gap-2">
              <svg className="w-5 h-5 text-txt-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Grid Actions...
            </button>
            <button className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold flex items-center gap-2">
              <svg className="w-5 h-5 text-txt-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
        <div className="flex-1 overflow-auto">
          <table className="table-fixed w-full divide-y divide-border-subtle">
            <colgroup>
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[8%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[8%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[8%]" />
              <col className="w-[5%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Commands
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">ID</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Timestamp</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Source Warehou...</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Destination War...</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Cases</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Bottles</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Packa...</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">PGs</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Wire...</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">User</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Taxed Transfer</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Tax Payment</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Value</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <span className="truncate">File Archive</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="15" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading transfers...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="15" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="15" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((transfer) => {
                  const id = transfer.id || '—'
                  const timestamp = transfer.transactionDate || transfer.createdAt || ''
                  const timestampDisplay = timestamp ? new Date(timestamp).toLocaleDateString('en-US', { 
                    month: '2-digit', 
                    day: '2-digit', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : '—'
                  const sourceWarehouse = getWarehouseName(transfer.sourceWarehouse)
                  const destinationWarehouse = getWarehouseName(transfer.destinationWarehouse)
                  const totalCases = calculateTotalCases(transfer.products)
                  const totalBottles = calculateTotalBottles(transfer.products)
                  const totalPackages = calculateTotalPackages(transfer.products)
                  const totalPGs = '—' // TODO: Calculate if available
                  const wire = '—' // TODO: Add wire field if available
                  const user = getUserDisplay(transfer.user || transfer.userId)
                  const taxedTransfer = transfer.taxedTransfer ? 'Yes' : 'No'
                  const taxPayment = transfer.taxPayment || '—'
                  const value = formatCurrency(calculateTotalValue(transfer.products))

                  return (
                    <tr key={transfer.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDetails(transfer)}
                            className="text-accent-gold hover:text-accent-gold-light transition-colors"
                            title="Details"
                          >
                            D
                          </button>
                          <span className="text-txt-muted">|</span>
                          <button
                            onClick={() => handleEdit(transfer)}
                            className="text-accent-gold hover:text-accent-gold-light transition-colors"
                            title="Edit"
                          >
                            E
                          </button>
                          <span className="text-txt-muted">|</span>
                          <button
                            onClick={() => handleDelete(transfer.id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                            title="Delete"
                          >
                            Del
                          </button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight font-medium">
                        <div className="truncate" title={id}>{id.substring(0, 8)}...</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={timestamp}>{timestampDisplay}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={sourceWarehouse}>{sourceWarehouse}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={destinationWarehouse}>{destinationWarehouse}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalCases}>{formatNumber(totalCases)}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalBottles}>{formatNumber(totalBottles)}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalPackages}>{formatNumber(totalPackages)}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalPGs}>{totalPGs}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={wire}>{wire}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={user}>{user}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={taxedTransfer}>{taxedTransfer}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={taxPayment}>{taxPayment}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={value}>{value}</div>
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
              className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
            >
              ««
            </button>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
            >
              «
            </button>
            <span className="text-txt-secondary px-4">
              Page{' '}
              <input
                type="number"
                value={currentPage}
                onChange={(e) => handlePageChange(Number(e.target.value))}
                min="1"
                max={totalPages || 1}
                className="w-14 text-center bg-raised border border-border rounded-button text-txt-primary py-1"
              />{' '}
              of <span className="font-semibold text-accent-gold">{totalPages || 1}</span>
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
            >
              »
            </button>
            <button
              onClick={() => handlePageChange(totalPages)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
            >
              »»
            </button>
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
              <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
            </span>
            <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium">
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FinishedGoodsTransfersLogs
