import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function PriceLists() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [priceListItems, setPriceListItems] = useState([])
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [sortColumn, setSortColumn] = useState(null)
  const [sortDirection, setSortDirection] = useState('asc')

  // Load price list items, customers, and products from DynamoDB
  useEffect(() => {
    if (userId) {
      loadPriceListItems()
      loadCustomers()
      loadProducts()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadPriceListItems()
          loadCustomers()
          loadProducts()
        } else {
          setLoading(false)
          setError('You must be signed in to load price lists.')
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

  const loadProducts = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('product_masters', userId).catch(() => [])
      setProducts(items)
    } catch (err) {
      console.error('Error loading products:', err)
    }
  }

  const loadPriceListItems = async () => {
    if (!userId) {
      setError('You must be signed in to load price lists.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load customer price lists - could be from customer_price_lists table
      const items = await dynamoDBService.scanTable('customer_price_lists', userId).catch(() => [])
      // If no customer_price_lists table, try loading from a different table or create sample data structure
      if (items.length === 0) {
        // Try alternative table names
        const altItems = await dynamoDBService.scanTable('price_lists', userId).catch(() => [])
        items.push(...altItems)
      }
      setPriceListItems(items)
    } catch (err) {
      console.error('Error loading price list items:', err)
      setError(err.message)
      setPriceListItems([])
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

  const handleClearFilter = () => {
    setSelectedCustomer(null)
  }

  const getCustomerName = (customerId) => {
    if (!customerId) return '—'
    const customer = customers.find(c => c.id === customerId)
    return customer?.name || customerId || '—'
  }

  const getProductName = (productId) => {
    if (!productId) return '—'
    const product = products.find(p => p.id === productId)
    return product?.name || productId || '—'
  }

  // Filter and sort data
  let filteredItems = [...priceListItems]
  
  if (selectedCustomer) {
    filteredItems = filteredItems.filter(item => 
      item.customerId === selectedCustomer || item.customer === selectedCustomer
    )
  }

  if (sortColumn) {
    filteredItems.sort((a, b) => {
      let aVal, bVal
      switch (sortColumn) {
        case 'customer':
          aVal = getCustomerName(a.customerId || a.customer)
          bVal = getCustomerName(b.customerId || b.customer)
          break
        case 'product':
          aVal = getProductName(a.productId || a.product)
          bVal = getProductName(b.productId || b.product)
          break
        case 'pricePerCase':
          aVal = parseFloat(a.pricePerCase || a.customerPricePerCase || 0)
          bVal = parseFloat(b.pricePerCase || b.customerPricePerCase || 0)
          break
        case 'pricePerBottle':
          aVal = parseFloat(a.pricePerBottle || a.customerPricePerBottle || 0)
          bVal = parseFloat(b.pricePerBottle || b.customerPricePerBottle || 0)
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

  const totalItems = filteredItems.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = filteredItems.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const formatPrice = (num) => {
    if (num === '' || num === null || num === undefined) return '0.000000'
    const value = typeof num === 'number' ? num : parseFloat(num) || 0
    return value.toFixed(6)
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
            Customer Price List
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('price-lists.csv', priceListItems)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-bold btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tab */}
      {selectedCustomer && (
        <div className="flex-shrink-0 mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-raised border border-border rounded-card">
            <span className="text-txt-secondary text-sm">
              {1} Customer
            </span>
            <button
              onClick={handleClearFilter}
              className="text-txt-muted hover:text-txt-primary transition-colors"
              title="Clear filter"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
        <div className="flex-1 overflow-auto">
          <table className="table-fixed w-full divide-y divide-border-subtle">
            <colgroup>
              <col className="w-[25%]" />
              <col className="w-[35%]" />
              <col className="w-[20%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span>Customer</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('customer')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('customer')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span>Product</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('product')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('product')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">
                  <div className="flex items-center justify-end gap-2">
                    <span>Customer $/CS</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('pricePerCase')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('pricePerCase')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">
                  <div className="flex items-center justify-end gap-2">
                    <span>Customer $/Btl</span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => handleSort('pricePerBottle')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSort('pricePerBottle')}
                        className="text-txt-muted hover:text-accent-gold transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button className="text-txt-muted hover:text-accent-gold transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading price list items...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((item, index) => {
                  const customer = getCustomerName(item.customerId || item.customer)
                  const product = getProductName(item.productId || item.product)
                  const pricePerCase = formatPrice(item.pricePerCase || item.customerPricePerCase || 0)
                  const pricePerBottle = formatPrice(item.pricePerBottle || item.customerPricePerBottle || 0)

                  return (
                    <tr key={item.id || index} className="hover:bg-raised/50 transition-colors">
                      <td className="px-4 py-3 text-sm text-txt-secondary">
                        <div className="truncate" title={customer}>{customer}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-txt-secondary">
                        <div className="truncate" title={product}>{product}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-txt-secondary text-right">
                        <div className="truncate text-right" title={pricePerCase}>{pricePerCase}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-txt-secondary text-right">
                        <div className="truncate text-right" title={pricePerBottle}>{pricePerBottle}</div>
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
              className="px-2 py-1 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &lt;&lt;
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
              onClick={() => handlePageChange(totalPages)}
              disabled={currentPage === totalPages}
              className="px-2 py-1 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &gt;&gt;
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
            <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PriceLists
