import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import BulkUploadModal from '../../components/BulkUploadModal'
import { ordersConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function SalesOrderLog() {
  const navigate = useNavigate()
  const userId = useUserId()
  const { user: authUser } = useAuth()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [orders, setOrders] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [overviewItem, setOverviewItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  // Load orders, warehouses, and customers from DynamoDB
  useEffect(() => {
    if (userId) {
      loadOrders()
      loadWarehouses()
      loadCustomers()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadOrders()
          loadWarehouses()
          loadCustomers()
        } else {
          setLoading(false)
          setError('You must be signed in to load orders.')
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

  const loadCustomers = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('customers', userId).catch(() => [])
      setCustomers(items)
    } catch (err) {
      console.error('Error loading customers:', err)
    }
  }

  const loadOrders = async () => {
    if (!userId) {
      setError('You must be signed in to load orders.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      const items = await dynamoDBService.scanTable('sales_orders', userId).catch(() => [])
      // Sort by order date (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.transactionDate || a.orderDate || a.createdAt || 0)
        const dateB = new Date(b.transactionDate || b.orderDate || b.createdAt || 0)
        return dateB - dateA
      })
      setOrders(items)
    } catch (err) {
      console.error('Error loading orders:', err)
      setError(err.message)
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete orders.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this order?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('sales_orders', { id }, userId)
      loadOrders()
    } catch (err) {
      console.error('Error deleting order:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleOverview = (item) => {
    if (item) setOverviewItem(item)
  }

  const handleEditItem = (item) => {
    if (item) setEditItem(item)
  }

  const totalItems = orders.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = orders.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const formatNumber = (num, decimals = 0) => {
    if (num === '' || num === null || num === undefined) return '0'
    return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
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

  const getCustomerName = (customerId) => {
    if (!customerId) return '—'
    const customer = customers.find(c => c.id === customerId)
    return customer?.name || '—'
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

  const calculateTotalWeight = (products) => {
    // TODO: Calculate weight if available in product data
    return 0
  }

  const calculateTotalValue = (products) => {
    // TODO: Calculate actual value if available in product data
    return 0
  }

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '—'
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const year = date.getFullYear()
      const hours = date.getHours()
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const ampm = hours >= 12 ? 'PM' : 'AM'
      const displayHours = hours % 12 || 12
      return `${month}-${day}-${year} ${displayHours}:${minutes} ${ampm}`
    } catch {
      return '—'
    }
  }


  return (
    <>
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Finished Products
          </span>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h1 className="text-title text-txt-primary">
              All Orders
            </h1>
            <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('sales-orders.csv', orders)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
 Export CSV
</button>
<button onClick={() => setShowBulkUpload(true)} className="px-4 py-2 bg-accent-gold/10 border border-accent-gold/30 text-accent-gold rounded-card hover:bg-accent-gold/20 hover:border-accent-gold/50 transition-colors duration-150 font-semibold text-sm flex items-center gap-2">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l4 4m0 0l4-4m-4 4V4" /></svg>
 Bulk Upload
</button>
            </div>
          </div>
          {/* Filter Bar */}
          <div>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter"
                className="w-full px-4 py-2 bg-base border border-border rounded-card text-txt-primary pr-10"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
        <div className="flex-1 overflow-auto">
          <table className="table-fixed w-full divide-y divide-border-subtle">
            <colgroup>
              <col className="w-[8%]" />
              <col className="w-[4%]" />
              <col className="w-[6%]" />
              <col className="w-[5%]" />
              <col className="w-[8%]" />
              <col className="w-[7%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[5%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  COMMANDS
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">ORDER #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">ORDER DATE</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">STATUS</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">DOMESTIC/WAREHOUSE</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">CUSTOMER</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">PO/REF #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">INVOICE #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">BOL NO.</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">SHIP DATE</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">C.E.S. TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">P.O.S. TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">R.F.C. TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">TAX TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">W.S. TOTAL</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">W.G.</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">USER</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <span className="truncate">FILE ARCHIVE</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading orders...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((order) => {
                  const orderNumber = order.orderNumber || order.id?.substring(0, 6) || '—'
                  const orderDate = formatDate(order.transactionDate || order.orderDate || order.createdAt)
                  const status = order.status || 'Completed'
                  const domain = order.domain || 'Domestic'
                  const warehouse = getWarehouseName(order.sourceWarehouse || order.warehouse)
                  const domesticWarehouse = `${domain}/${warehouse}`
                  const customer = getCustomerName(order.customer)
                  const poRef = order.poRef || order.poNumber || '—'
                  const invoiceNumber = order.invoiceNumber || order.invoice || '—'
                  const bolNumber = order.bol || order.bolNumber || '—'
                  const shipDate = formatDate(order.shipDate || order.requestedShipDate)
                  const total = formatCurrency(calculateTotalValue(order.products))
                  const cesTotal = formatCurrency(order.cesTotal || 0)
                  const posTotal = formatCurrency(order.posTotal || 0)
                  const rfcTotal = formatCurrency(order.rfcTotal || 0)
                  const taxTotal = formatCurrency(order.totalTax || 0)
                  const wsTotal = formatCurrency(order.totalWS || 0)
                  const wgTotal = formatCurrency(order.totalWG || 0)
                  const user = getUserDisplay(order.user || order.userId)

                  return (
                    <tr key={order.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(order.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleEditItem(order)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleOverview(order)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight font-medium">
                        <div className="truncate" title={orderNumber}>{orderNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={orderDate}>{orderDate}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={status}>{status}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={domesticWarehouse}>{domesticWarehouse}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={customer}>{customer}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={poRef}>{poRef}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={invoiceNumber}>{invoiceNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={bolNumber}>{bolNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={shipDate}>{shipDate}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={total}>{total}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={cesTotal}>{cesTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={posTotal}>{posTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={rfcTotal}>{rfcTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={taxTotal}>{taxTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={wsTotal}>{wsTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={wgTotal}>{wgTotal}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={user}>{user}</div>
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
          <div className="flex items-center gap-4 mb-4 sm:mb-0">
            <span className="text-txt-secondary">
              Page <span className="font-semibold text-accent-gold">{currentPage}</span> of <span className="font-semibold text-accent-gold">{totalPages || 1}</span>
            </span>
            <select
              value={itemsPerPage}
              onChange={handleItemsPerPageChange}
              className="bg-raised border border-border rounded-button text-txt-primary py-1.5 px-3 cursor-pointer"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
            <span className="text-txt-secondary">items per page</span>
          </div>

          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            <span className="text-txt-secondary">
              <span className="font-semibold text-accent-gold">{startIndex + 1}</span>-<span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
            </span>
            <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium">
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
 
 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadOrders() }}
  uploadConfig={ordersConfig}
 />
 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={ordersConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={ordersConfig} onSaveComplete={() => { setEditItem(null); loadOrders() }} />
 </>
 )
}

export default SalesOrderLog
