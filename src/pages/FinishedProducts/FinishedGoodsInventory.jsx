import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function FinishedGoodsInventory() {
 const userId = useUserId()
 const [warehouses, setWarehouses] = useState([])
 const [loadingWarehouses, setLoadingWarehouses] = useState(false)
 const [selectedWarehouse, setSelectedWarehouse] = useState('')
 const [productMasters, setProductMasters] = useState([])
 const [loadingProducts, setLoadingProducts] = useState(false)
 const [inventoryData, setInventoryData] = useState([])
 const [loadingInventory, setLoadingInventory] = useState(false)
 const [searchQuery, setSearchQuery] = useState('')
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)

 // Load warehouses and product masters
 useEffect(() => {
  if (userId) {
   loadWarehouses()
   loadProductMasters()
  }
 }, [userId])

 // Load inventory when warehouse is selected
 useEffect(() => {
  if (userId && selectedWarehouse) {
   loadInventory()
  } else {
   setInventoryData([])
  }
 }, [userId, selectedWarehouse])

 const loadWarehouses = async () => {
  if (!userId) {
   setLoadingWarehouses(false)
   return
  }
  try {
   setLoadingWarehouses(true)
   const items = await dynamoDBService.scanTable('warehouses', userId).catch(() => [])
   items.sort((a, b) => {
    const orderA = a.sortOrder || 999
    const orderB = b.sortOrder || 999
    if (orderA !== orderB) return orderA - orderB
    return (a.name || '').localeCompare(b.name || '')
   })
   setWarehouses(items)
   // Set default warehouse if available
   if (items.length > 0 && !selectedWarehouse) {
    const defaultWarehouse = items.find(w => w.name?.toLowerCase().includes('default')) || items[0]
    setSelectedWarehouse(defaultWarehouse.id)
   }
  } catch (err) {
   console.error('Error loading warehouses:', err)
   setWarehouses([])
  } finally {
   setLoadingWarehouses(false)
  }
 }

 const loadProductMasters = async () => {
  if (!userId) {
   setLoadingProducts(false)
   return
  }
  try {
   setLoadingProducts(true)
   const items = await dynamoDBService.scanTable('product_masters', userId).catch(() => [])
   items.sort((a, b) => {
    const orderA = a.sortOrder || 999
    const orderB = b.sortOrder || 999
    if (orderA !== orderB) return orderA - orderB
    return (a.name || '').localeCompare(b.name || '')
   })
   setProductMasters(items)
  } catch (err) {
   console.error('Error loading product masters:', err)
   setProductMasters([])
  } finally {
   setLoadingProducts(false)
  }
 }

 const loadInventory = async () => {
  if (!userId || !selectedWarehouse) {
   setLoadingInventory(false)
   return
  }
  try {
   setLoadingInventory(true)
   // Load finished goods inventory from database
   const items = await dynamoDBService.scanTable('finished_goods_inventory', userId).catch(() => [])
   
   // Filter by warehouse
   const warehouseItems = items.filter(item => item.warehouseId === selectedWarehouse)
   
   // Merge with product masters to get full product info
   const mergedData = productMasters.map(product => {
    const inventoryItem = warehouseItems.find(inv => inv.productId === product.id)
    return {
     productId: product.id,
     productName: product.name || 'Unnamed Product',
     bottlingDate: inventoryItem?.bottlingDate || '',
     casesInStock: inventoryItem?.casesInStock || 0,
     bottlesInStock: inventoryItem?.bottlesInStock || 0,
     mixedPacksInStock: inventoryItem?.mixedPacksInStock || 0,
     totalValue: inventoryItem?.totalValue || 0,
     lotNumber: inventoryItem?.lotNumber || '',
     warehouseId: selectedWarehouse
    }
   })
   
   setInventoryData(mergedData)
  } catch (err) {
   console.error('Error loading inventory:', err)
   setInventoryData([])
  } finally {
   setLoadingInventory(false)
  }
 }

 // Filter inventory by search query
 const filteredInventory = inventoryData.filter(item => 
  !searchQuery || 
  (item.productName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
  (item.lotNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
 )

 const totalItems = filteredInventory.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = filteredInventory.slice(startIndex, endIndex)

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

 return (
  <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
   {/* Header Section */}
   <div className="flex-shrink-0 mb-4">
    <div className="flex items-center justify-between mb-4">
     <h1 className="page-header-title">Finished Goods Inventory</h1>
     <div className="flex gap-3">
<button onClick={() => exportToCsv('finished-goods-inventory.csv', inventoryData)} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors font-medium btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
     </div>
    </div>

    {/* Warehouse Selection and Search */}
    <div className="flex flex-col sm:flex-row gap-4 mb-4">
     <div className="flex-1">
      <label className="block text-txt-secondary font-semibold mb-2">
       Warehouse
      </label>
      <select
       value={selectedWarehouse}
       onChange={(e) => {
        setSelectedWarehouse(e.target.value)
        setCurrentPage(1)
       }}
       disabled={loadingWarehouses}
       className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
      >
       <option value="">
        {loadingWarehouses ? 'Loading...' : warehouses.length === 0 ? 'No warehouses found' : 'Select Warehouse...'}
       </option>
       {warehouses.map((warehouse) => (
        <option key={warehouse.id} value={warehouse.id}>
         {warehouse.name || 'Unnamed Warehouse'}
        </option>
       ))}
      </select>
     </div>
     <div className="flex-1">
      <label className="block text-txt-secondary font-semibold mb-2">
       Search Products
      </label>
      <input
       type="text"
       value={searchQuery}
       onChange={(e) => {
        setSearchQuery(e.target.value)
        setCurrentPage(1)
       }}
       placeholder="Search by product name or lot number..."
       className="w-full px-4 py-3 input-dark"
      />
     </div>
    </div>
   </div>

   {/* Table Container */}
   <div className="flex-1 flex flex-col bg-raised rounded-button border border-border min-h-0">
    <div className="flex-1 overflow-auto">
     <table className="table-fixed w-full">
      <colgroup>
       <col style={{ width: '20%' }} />
       <col style={{ width: '8%' }} />
       <col style={{ width: '12%' }} />
       <col style={{ width: '12%' }} />
       <col style={{ width: '12%' }} />
       <col style={{ width: '12%' }} />
       <col style={{ width: '12%' }} />
       <col style={{ width: '12%' }} />
      </colgroup>
      <thead className="bg-raised sticky top-0 z-10">
       <tr>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Product</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Lot Number</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Bottling Date</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Cases/Mixed Packs In Stock</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Bottles In Stock</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Total Cases</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Total Bottles</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Total Value</th>
       </tr>
      </thead>
      <tbody className="bg-base divide-y divide-border-subtle">
       {loadingInventory || loadingProducts ? (
        <tr>
         <td colSpan={8} className="px-4 py-8 text-center text-txt-muted">
          Loading inventory...
         </td>
        </tr>
       ) : !selectedWarehouse ? (
        <tr>
         <td colSpan={8} className="px-4 py-8 text-center text-txt-muted">
          Please select a warehouse to view inventory.
         </td>
        </tr>
       ) : currentItems.length === 0 ? (
        <tr>
         <td colSpan={8} className="px-4 py-8 text-center text-txt-muted">
          {searchQuery ? 'No products found matching your search.' : 'No inventory found for this warehouse.'}
         </td>
        </tr>
       ) : (
        currentItems.map((item) => {
         const totalCases = item.casesInStock + item.mixedPacksInStock
         const totalBottles = item.bottlesInStock
         return (
          <tr key={item.productId} className="hover:bg-raised/30">
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={item.productName}>
            {item.productName}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={item.lotNumber || ''}>
            {item.lotNumber || '—'}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={item.bottlingDate || ''}>
            {item.bottlingDate || '—'}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
            {formatNumber(item.casesInStock + item.mixedPacksInStock, 0)}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
            {formatNumber(item.bottlesInStock, 0)}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
            {formatNumber(totalCases, 0)}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
            {formatNumber(totalBottles, 0)}
           </td>
           <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
            {formatCurrency(item.totalValue)}
           </td>
          </tr>
         )
        })
       )}
      </tbody>
     </table>
    </div>
   </div>

   {/* Pagination Footer */}
   <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border mt-4 rounded-button">
    <div className="flex items-center space-x-2 mb-2 sm:mb-0">
     <button
      onClick={() => handlePageChange(1)}
      disabled={currentPage === 1}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      ««
     </button>
     <button
      onClick={() => handlePageChange(currentPage - 1)}
      disabled={currentPage === 1}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      «
     </button>
     <span className="text-txt-secondary">
      <button
       onClick={() => handlePageChange(currentPage - 1)}
       disabled={currentPage === 1}
       className="px-2 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
      >
       &lt;
      </button>
      {' '}
      <input
       type="number"
       value={currentPage}
       onChange={(e) => handlePageChange(Number(e.target.value))}
       className="w-12 text-center bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 mx-1"
      />
      {' '}
      <button
       onClick={() => handlePageChange(currentPage + 1)}
       disabled={currentPage === totalPages}
       className="px-2 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
      >
       &gt;
      </button>
     </span>
     <button
      onClick={() => handlePageChange(currentPage + 1)}
      disabled={currentPage === totalPages}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      »
     </button>
     <button
      onClick={() => handlePageChange(totalPages)}
      disabled={currentPage === totalPages}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      »»
     </button>
    </div>

    <div className="flex items-center space-x-2 text-txt-secondary">
     <span>Items per page:</span>
     <select
      value={itemsPerPage}
      onChange={handleItemsPerPageChange}
      className="bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
     >
      <option value="25">25</option>
      <option value="50">50</option>
      <option value="100">100</option>
     </select>
    </div>
   </div>

   {/* Help Button - Bottom Right */}
   <div className="fixed bottom-6 right-6">
    <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center hover:bg-raised">
     <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
     </svg>
    </button>
   </div>
  </div>
 )
}

export default FinishedGoodsInventory
