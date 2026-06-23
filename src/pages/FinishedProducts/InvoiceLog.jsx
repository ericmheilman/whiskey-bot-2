import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function InvoiceLog() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [invoices, setInvoices] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load invoices and customers from DynamoDB
  useEffect(() => {
    if (userId) {
      loadInvoices()
      loadCustomers()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadInvoices()
          loadCustomers()
        } else {
          setLoading(false)
          setError('You must be signed in to load invoices.')
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [userId])

  const loadCustomers = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('customers', userId).catch(() => [])
      setCustomers(items)
    } catch (err) {
      console.error('Error loading customers:', err)
    }
  }

  const loadInvoices = async () => {
    if (!userId) {
      setError('You must be signed in to load invoices.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load invoices - could be from invoices table or sales_orders table
      const items = await dynamoDBService.scanTable('invoices', userId).catch(() => [])
      // If no invoices table, try loading from sales_orders
      if (items.length === 0) {
        const orders = await dynamoDBService.scanTable('sales_orders', userId).catch(() => [])
        // Convert orders to invoice format
        const invoiceItems = orders.map(order => ({
          ...order,
          invoiceNumber: order.invoiceNumber || order.invoice || '',
          invoiceDate: order.invoiceDate || order.transactionDate || order.createdAt,
          dueDate: order.dueDate || '',
          status: order.status || 'New',
          totalProduct: order.totalProduct || 0,
          totalInvoice: order.totalInvoice || order.totalValue || 0
        }))
        items.push(...invoiceItems)
      }
      // Sort by invoice date (newest first)
      items.sort((a, b) => {
        const dateA = new Date(a.invoiceDate || a.createdAt || 0)
        const dateB = new Date(b.invoiceDate || b.createdAt || 0)
        return dateB - dateA
      })
      setInvoices(items)
    } catch (err) {
      console.error('Error loading invoices:', err)
      setError(err.message)
      setInvoices([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) {
      alert('You must be signed in to delete invoices.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this invoice?')) {
      return
    }
    try {
      await dynamoDBService.deleteItem('invoices', { id }, userId)
      loadInvoices()
    } catch (err) {
      console.error('Error deleting invoice:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleEdit = (invoice) => {
    // TODO: Navigate to edit page with invoice data
    console.log('Edit invoice:', invoice)
  }

  const handleApprove = (invoice) => {
    // TODO: Implement approve functionality
    console.log('Approve invoice:', invoice)
  }

  const totalItems = invoices.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = invoices.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const formatCurrency = (num) => {
    if (num === '' || num === null || num === undefined) return '$0.00'
    return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
  }

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '—'
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const year = date.getFullYear()
      return `${month}-${day}-${year}`
    } catch {
      return '—'
    }
  }

  const getCustomerName = (customerId) => {
    if (!customerId) return '—'
    const customer = customers.find(c => c.id === customerId)
    return customer?.name || '—'
  }

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = []
    const maxVisible = 9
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
            Invoices
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('invoice-log.csv', invoices)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-bold btn-export-csv">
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
              <col className="w-[6%]" />
              <col className="w-[10%]" />
              <col className="w-[6%]" />
              <col className="w-[8%]" />
              <col className="w-[6%]" />
              <col className="w-[8%]" />
              <col className="w-[8%]" />
              <col className="w-[8%]" />
              <col className="w-[8%]" />
              <col className="w-[6%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Commands
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Order #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Customer</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Invoice #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">PO/Ref #</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Status</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Invoice Date</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Due Date</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Total Product</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
                  <span className="truncate">Total Invoice</span>
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  <span className="truncate">File Archive</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="11" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading invoices...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="11" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="11" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((invoice) => {
                  const orderNumber = invoice.orderNumber || invoice.orderId || invoice.id?.substring(0, 6) || '—'
                  const customer = getCustomerName(invoice.customer || invoice.customerId)
                  const invoiceNumber = invoice.invoiceNumber || invoice.invoice || '—'
                  const poRef = invoice.poRef || invoice.poNumber || '—'
                  const status = invoice.status || 'New'
                  const invoiceDate = formatDate(invoice.invoiceDate)
                  const dueDate = formatDate(invoice.dueDate)
                  const totalProduct = formatCurrency(invoice.totalProduct || 0)
                  const totalInvoice = formatCurrency(invoice.totalInvoice || invoice.totalValue || 0)

                  return (
                    <tr key={invoice.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(invoice)}
                            className="text-accent-gold hover:text-accent-gold-light transition-colors"
                            title="Edit"
                          >
                            Edit
                          </button>
                          <span className="text-txt-muted">|</span>
                          <button
                            onClick={() => handleApprove(invoice)}
                            className="text-accent-gold hover:text-accent-gold-light transition-colors"
                            title="Approve"
                          >
                            Approve
                          </button>
                          <span className="text-txt-muted">|</span>
                          <button
                            onClick={() => handleDelete(invoice.id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                            title="Delete"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight font-medium">
                        <div className="truncate" title={orderNumber}>{orderNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={customer}>{customer}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={invoiceNumber}>{invoiceNumber}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={poRef}>{poRef}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={status}>{status}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={invoiceDate}>{invoiceDate}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={dueDate}>{dueDate}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalProduct}>{totalProduct}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={totalInvoice}>{totalInvoice}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <select className="bg-raised border border-border rounded text-txt-primary text-[11px] px-1 py-0.5 w-full">
                          <option>Select Option.. V</option>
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
              Page <span className="font-semibold text-accent-gold">{currentPage}</span>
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
            <span className="text-txt-secondary ml-4">
              {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
            </span>
          </div>

          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium">
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default InvoiceLog
