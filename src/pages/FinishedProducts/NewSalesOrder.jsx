import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewSalesOrder() {
  const navigate = useNavigate()
  const userId = useUserId()
  
  // State for warehouses and customers
  const [warehouses, setWarehouses] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(false)
  const [customers, setCustomers] = useState([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  
  // State for product masters and inventory
  const [productMasters, setProductMasters] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [inventoryData, setInventoryData] = useState([])
  const [loadingInventory, setLoadingInventory] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState({
    transactionDate: new Date().toLocaleString('en-US', { 
      month: 'numeric', 
      day: 'numeric', 
      year: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    }),
    customer: '',
    sourceWarehouse: '',
    transferType: 'Move To Warehouse',
    destinationWarehouse: '',
    addCarrierInformation: false,
    shipNow: false,
    requestedShipDate: '',
    confirmedPickupDate: '',
    poRef: '',
    bol: '',
    notes: ''
  })
  
  // Product transfer quantities
  const [productTransfers, setProductTransfers] = useState({})
  
  // Load warehouses, customers, and product masters
  useEffect(() => {
    if (userId) {
      loadWarehouses()
      loadCustomers()
      loadProductMasters()
    }
  }, [userId])
  
  // Load inventory when source warehouse changes
  useEffect(() => {
    if (userId && formData.sourceWarehouse) {
      loadInventory()
    } else {
      setInventoryData([])
    }
  }, [userId, formData.sourceWarehouse])
  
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
      if (items.length > 0 && !formData.sourceWarehouse) {
        const defaultWarehouse = items.find(w => w.name?.toLowerCase().includes('default')) || items[0]
        setFormData(prev => ({ ...prev, sourceWarehouse: defaultWarehouse.id }))
      }
    } catch (err) {
      console.error('Error loading warehouses:', err)
      setWarehouses([])
    } finally {
      setLoadingWarehouses(false)
    }
  }
  
  const loadCustomers = async () => {
    if (!userId) {
      setLoadingCustomers(false)
      return
    }
    try {
      setLoadingCustomers(true)
      const items = await dynamoDBService.scanTable('customers', userId).catch(() => [])
      items.sort((a, b) => {
        return (a.name || '').localeCompare(b.name || '')
      })
      setCustomers(items)
    } catch (err) {
      console.error('Error loading customers:', err)
      setCustomers([])
    } finally {
      setLoadingCustomers(false)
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
    if (!userId || !formData.sourceWarehouse) {
      setLoadingInventory(false)
      return
    }
    try {
      setLoadingInventory(true)
      // Load finished goods inventory from database
      const items = await dynamoDBService.scanTable('finished_goods_inventory', userId).catch(() => [])
      
      // Filter by warehouse
      const warehouseItems = items.filter(item => item.warehouseId === formData.sourceWarehouse)
      
      // Merge with product masters to get full product info
      const mergedData = productMasters.map(product => {
        const inventoryItem = warehouseItems.find(inv => inv.productId === product.id)
        return {
          productId: product.id,
          productName: product.name || 'Unnamed Product',
          bottlingDate: inventoryItem?.bottlingDate || 'N/A',
          casesInStock: inventoryItem?.casesInStock || 0,
          bottlesInStock: inventoryItem?.bottlesInStock || 0,
          mixedPacksInStock: inventoryItem?.mixedPacksInStock || 0,
          lotNumber: inventoryItem?.lotNumber || '',
          warehouseId: formData.sourceWarehouse
        }
      })
      
      setInventoryData(mergedData)
      
      // Initialize product transfers
      const initialTransfers = {}
      mergedData.forEach(item => {
        initialTransfers[item.productId] = {
          casesToTransfer: '',
          bottlesToTransfer: ''
        }
      })
      setProductTransfers(initialTransfers)
    } catch (err) {
      console.error('Error loading inventory:', err)
      setInventoryData([])
    } finally {
      setLoadingInventory(false)
    }
  }
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }
  
  const handleProductTransferChange = (productId, field, value) => {
    setProductTransfers(prev => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [field]: value
      }
    }))
  }
  
  const formatNumber = (num) => {
    if (num === '' || num === null || num === undefined) return '0'
    return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : num
  }
  
  const getTotalCasesInStock = (item) => {
    return (item.casesInStock || 0) + (item.mixedPacksInStock || 0)
  }
  
  const handleEditInvoice = () => {
    // TODO: Navigate to invoice edit page
    console.log('Edit invoice')
  }
  
  const handleNext = async (e) => {
    e.preventDefault()
    
    // Validate required fields
    if (!formData.customer) {
      alert('Please select a customer.')
      return
    }
    
    if (!formData.sourceWarehouse) {
      alert('Please select a source warehouse.')
      return
    }
    
    if (!formData.destinationWarehouse) {
      alert('Please select a destination warehouse.')
      return
    }
    
    // Check if at least one product has transfer quantities
    const hasTransfers = Object.values(productTransfers).some(
      transfer => (transfer.casesToTransfer && parseFloat(transfer.casesToTransfer) > 0) || 
                  (transfer.bottlesToTransfer && parseFloat(transfer.bottlesToTransfer) > 0)
    )
    
    if (!hasTransfers) {
      alert('Please specify order quantities for at least one product.')
      return
    }
    
    // Prepare sales order data
    const salesOrderData = {
      ...formData,
      products: Object.entries(productTransfers)
        .filter(([_, transfer]) => (transfer.casesToTransfer && parseFloat(transfer.casesToTransfer) > 0) || 
                                    (transfer.bottlesToTransfer && parseFloat(transfer.bottlesToTransfer) > 0))
        .map(([productId, transfer]) => {
          const product = inventoryData.find(item => item.productId === productId)
          return {
            productId,
            productName: product?.productName || '',
            casesToTransfer: parseFloat(transfer.casesToTransfer) || 0,
            bottlesToTransfer: parseFloat(transfer.bottlesToTransfer) || 0,
            casesInStock: product?.casesInStock || 0,
            mixedPacksInStock: product?.mixedPacksInStock || 0,
            bottlesInStock: product?.bottlesInStock || 0
          }
        }),
      createdAt: new Date().toISOString(),
      userId
    }
    
    try {
      // Save to database
      await dynamoDBService.putItem('sales_orders', {
        id: crypto.randomUUID(),
        ...salesOrderData
      }, userId)
      
      // Navigate to next step or success page
      navigate('/finished-products/sales-order-log')
    } catch (error) {
      console.error('Error saving sales order:', error)
      alert('Failed to save sales order. Please try again.')
    }
  }
  
  const handleCancel = () => {
    navigate('/finished-products/sales-order-log')
  }
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="page-header-title">New Sales Order</h1>
      </div>
      
      {/* Main Layout: Sidebar + Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar */}
        <div className="lg:col-span-3">
          <div className="relative overflow-hidden rounded-card bg-surface border border-border p-6">
            <div className="space-y-6">
              {/* Customer Section */}
              <div>
                <label className="block text-sm font-semibold text-txt-secondary mb-2">
                  Customer
                </label>
                <select
                  name="customer"
                  value={formData.customer}
                  onChange={handleInputChange}
                  disabled={loadingCustomers}
                  className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 disabled:bg-base/20 disabled:cursor-not-allowed"
                >
                  <option value="">
                    {loadingCustomers ? 'Loading...' : 'Select Customer'}
                  </option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name || 'Unnamed Customer'}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* Add Carrier Information Toggle */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="addCarrierInformation"
                    checked={formData.addCarrierInformation}
                    onChange={handleInputChange}
                    className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
                  />
                  <span className="text-sm font-semibold text-txt-secondary">Add Carrier Information</span>
                </label>
              </div>
              
              {/* Ship Now Checkbox */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="shipNow"
                    checked={formData.shipNow}
                    onChange={handleInputChange}
                    className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
                  />
                  <span className="text-sm font-semibold text-txt-secondary">Ship Now</span>
                </label>
              </div>
              
              {/* Edit Invoice Button */}
              <div>
                <button
                  type="button"
                  onClick={handleEditInvoice}
                  className="w-full px-4 py-3 bg-raised border border-border text-txt-secondary rounded-card hover:bg-base/30 transition-colors duration-150 font-semibold"
                >
                  Edit Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Main Form Content */}
        <div className="lg:col-span-9">
          <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8">
            <form onSubmit={handleNext} className="space-y-8">
              {/* Transfer Details and Shipping Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Transfer Details */}
                <div className="space-y-6">
                  <h2 className="text-heading text-txt-primary mb-4">Transfer Details</h2>
                  
                  {/* Transaction Date */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Transaction Date
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        name="transactionDate"
                        value={formData.transactionDate}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 pr-20"
                        placeholder="2/16/2026 12:20 PM"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-2">
                        <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  {/* Source Warehouse */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Source Warehouse
                    </label>
                    <select
                      name="sourceWarehouse"
                      value={formData.sourceWarehouse}
                      onChange={handleInputChange}
                      disabled={loadingWarehouses}
                      className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 disabled:bg-base/20 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {loadingWarehouses ? 'Loading...' : 'Select Warehouse...'}
                      </option>
                      {warehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name || 'Unnamed Warehouse'}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Transfer Type */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Transfer Type
                    </label>
                    <select
                      name="transferType"
                      value={formData.transferType}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
                    >
                      <option value="Move To Warehouse">Move To Warehouse</option>
                      <option value="Shipment">Shipment</option>
                      <option value="Return">Return</option>
                    </select>
                  </div>
                  
                  {/* Destination Warehouse */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Destination Warehouse
                    </label>
                    <select
                      name="destinationWarehouse"
                      value={formData.destinationWarehouse}
                      onChange={handleInputChange}
                      disabled={loadingWarehouses}
                      className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 disabled:bg-base/20 disabled:cursor-not-allowed"
                    >
                      <option value="">Select Warehouse...</option>
                      {warehouses
                        .filter(w => w.id !== formData.sourceWarehouse)
                        .map((warehouse) => (
                          <option key={warehouse.id} value={warehouse.id}>
                            {warehouse.name || 'Unnamed Warehouse'}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                
                {/* Right Column - Shipping Details */}
                <div className="space-y-6">
                  <h2 className="text-heading text-txt-primary mb-4">Shipping Details</h2>
                  
                  {/* Requested Ship Date */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Requested Ship Date
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={formData.requestedShipDate ? (() => {
                          try {
                            const date = new Date(formData.requestedShipDate)
                            if (!isNaN(date.getTime())) {
                              return date.toISOString().split('T')[0]
                            }
                          } catch {}
                          return ''
                        })() : ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            setFormData(prev => ({ ...prev, requestedShipDate: e.target.value }))
                          } else {
                            setFormData(prev => ({ ...prev, requestedShipDate: '' }))
                          }
                        }}
                        className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 pr-10"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  {/* Confirmed Pickup Date */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      Confirmed Pickup Date
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={formData.confirmedPickupDate ? (() => {
                          try {
                            const date = new Date(formData.confirmedPickupDate)
                            if (!isNaN(date.getTime())) {
                              return date.toISOString().split('T')[0]
                            }
                          } catch {}
                          return ''
                        })() : ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            setFormData(prev => ({ ...prev, confirmedPickupDate: e.target.value }))
                          } else {
                            setFormData(prev => ({ ...prev, confirmedPickupDate: '' }))
                          }
                        }}
                        className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 pr-10"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  {/* PO/Ref# */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      PO/Ref#
                    </label>
                    <input
                      type="text"
                      name="poRef"
                      value={formData.poRef}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
                      placeholder=""
                    />
                  </div>
                  
                  {/* BOL# */}
                  <div>
                    <label className="block text-sm font-semibold text-txt-secondary mb-2">
                      BOL#
                    </label>
                    <input
                      type="text"
                      name="bol"
                      value={formData.bol}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
                      placeholder=""
                    />
                  </div>
                </div>
              </div>
              
              {/* Product List Table */}
              <div className="mt-8">
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-border rounded-card">
                    <thead className="bg-raised">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Bottling Date (YYMMDD)
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Cases/Mixed Packs In Stock
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Cases/Mixed Packs Ordered
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Bottles In Stock
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-txt-secondary uppercase tracking-wider">
                          Bottles Ordered
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-surface divide-y divide-border">
                      {loadingInventory || loadingProducts ? (
                        <tr>
                          <td colSpan="6" className="px-4 py-8 text-center text-txt-muted">
                            Loading inventory...
                          </td>
                        </tr>
                      ) : !formData.sourceWarehouse ? (
                        <tr>
                          <td colSpan="6" className="px-4 py-8 text-center text-txt-muted">
                            Please select a source warehouse to view products.
                          </td>
                        </tr>
                      ) : inventoryData.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="px-4 py-8 text-center text-txt-muted">
                            No inventory found for this warehouse.
                          </td>
                        </tr>
                      ) : (
                        inventoryData.map((item) => {
                          const transfer = productTransfers[item.productId] || { casesToTransfer: '', bottlesToTransfer: '' }
                          return (
                            <tr key={item.productId} className="hover:bg-raised/30">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    className="w-4 h-4 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
                                  />
                                  <span className="text-sm text-txt-primary font-medium">{item.productName}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-secondary">
                                {item.bottlingDate}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary text-right">
                                {formatNumber(getTotalCasesInStock(item))}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <input
                                  type="number"
                                  value={transfer.casesToTransfer || ''}
                                  onChange={(e) => handleProductTransferChange(item.productId, 'casesToTransfer', e.target.value)}
                                  min="0"
                                  step="1"
                                  className="w-24 px-2 py-1 bg-base border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                                  placeholder="0"
                                />
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary text-right">
                                {formatNumber(item.bottlesInStock)}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <input
                                  type="number"
                                  value={transfer.bottlesToTransfer || ''}
                                  onChange={(e) => handleProductTransferChange(item.productId, 'bottlesToTransfer', e.target.value)}
                                  min="0"
                                  step="1"
                                  className="w-24 px-2 py-1 bg-base border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                                  placeholder="0"
                                />
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* Notes Section */}
              <div className="mt-8">
                <label className="block text-sm font-semibold text-txt-secondary mb-2">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 resize-none"
                  placeholder="Enter any additional notes..."
                />
              </div>
              
              {/* Action Buttons */}
              <div className="flex justify-start gap-4 pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-3 bg-white border border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-button hover:bg-blue-700 transition-colors duration-150 font-semibold"
                >
                  Next
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NewSalesOrder
