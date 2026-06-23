import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewFinishedProductTIBOut() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [warehouses, setWarehouses] = useState([])
 const [loadingWarehouses, setLoadingWarehouses] = useState(false)
 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [productMasters, setProductMasters] = useState([])
 const [loadingProductMasters, setLoadingProductMasters] = useState(false)

 const [formData, setFormData] = useState({
  transactionDate: new Date().toLocaleString('en-US', { 
   month: 'numeric', 
   day: 'numeric', 
   year: 'numeric', 
   hour: 'numeric', 
   minute: '2-digit',
   hour12: true 
  }),
  sourceWarehouse: '',
  transferType: 'TIB Out To DSP',
  toDSP: '',
  consignee: 'National',
  retainingOwnership: false,
  wglRefNumber: '',
  tibOutNumber: '2',
  description: '',
  totalShipping: '0.00',
  notes: ''
 })

 const [productData, setProductData] = useState([])

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadWarehouses()
   loadDsps()
   loadProductMasters()
  }
 }, [userId])

 // Initialize product data when product masters are loaded
 useEffect(() => {
  if (productMasters.length > 0 && productData.length === 0) {
   const initialProductData = productMasters.map(product => ({
    productId: product.id,
    productName: product.name || 'Unnamed Product',
    bottlingDate: '',
    casesInStock: product.casesInStock || 0,
    bottlesInStock: product.bottlesInStock || 0,
    casesOrdered: '0',
    bottlesOrdered: '0',
    invoiceCost: '0.00',
    shippingCost: '5.00'
   }))
   setProductData(initialProductData)
  }
 }, [productMasters])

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
  } catch (err) {
   console.error('Error loading warehouses:', err)
   setWarehouses([])
  } finally {
   setLoadingWarehouses(false)
  }
 }

 const loadDsps = async () => {
  if (!userId) {
   setLoadingDsps(false)
   return
  }
  try {
   setLoadingDsps(true)
   const items = await dynamoDBService.scanTable('dsps', userId).catch(() => [])
   items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
   setDsps(items)
  } catch (err) {
   console.error('Error loading DSPs:', err)
   setDsps([])
  } finally {
   setLoadingDsps(false)
  }
 }

 const loadProductMasters = async () => {
  if (!userId) {
   setLoadingProductMasters(false)
   return
  }
  try {
   setLoadingProductMasters(true)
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
   setLoadingProductMasters(false)
  }
 }

 const handleInputChange = (e) => {
  const { name, value, type, checked } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: type === 'checkbox' ? checked : value
  }))
 }

 const handleProductChange = (productId, field, value) => {
  setProductData(prev => prev.map(product => {
   if (product.productId === productId) {
    return { ...product, [field]: value }
   }
   return product
  }))
 }

 const handleNext = async (e) => {
  e.preventDefault()

  if (!userId) {
   alert('You must be signed in to create finished product TIB out records.')
   return
  }

  if (!formData.sourceWarehouse) {
   alert('Please select a source warehouse.')
   return
  }

  if (!formData.toDSP) {
   alert('Please select a DSP.')
   return
  }

  // Check if at least one product has been ordered
  const hasOrders = productData.some(p => 
   (parseInt(p.casesOrdered || 0) > 0) || (parseInt(p.bottlesOrdered || 0) > 0)
  )

  if (!hasOrders) {
   alert('Please enter at least one product order (cases or bottles).')
   return
  }

  try {
   const orderedProducts = productData.filter(p => 
    (parseInt(p.casesOrdered || 0) > 0) || (parseInt(p.bottlesOrdered || 0) > 0)
   ).map(p => ({
    productId: p.productId,
    productName: p.productName,
    bottlingDate: p.bottlingDate || '',
    casesOrdered: parseInt(p.casesOrdered || 0),
    bottlesOrdered: parseInt(p.bottlesOrdered || 0),
    invoiceCost: parseFloat(p.invoiceCost || 0),
    shippingCost: parseFloat(p.shippingCost || 0)
   }))

   const tibOutData = {
    id: crypto.randomUUID(),
    type: 'Finished Product TIB Out',
    transactionDate: formData.transactionDate,
    sourceWarehouse: formData.sourceWarehouse,
    transferType: formData.transferType,
    toDSP: formData.toDSP,
    consignee: formData.consignee || '',
    retainingOwnership: formData.retainingOwnership,
    wglRefNumber: formData.wglRefNumber || '',
    tibOutNumber: formData.tibOutNumber,
    description: formData.description || '',
    totalShipping: parseFloat(formData.totalShipping || 0),
    notes: formData.notes || '',
    orderedProducts: orderedProducts,
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_out_logs', tibOutData, userId)

   alert('Finished product TIB out record created successfully!')
   navigate('/transfer-in-bond/tib-out-log')
  } catch (err) {
   console.error('Error creating finished product TIB out:', err)
   alert(`Failed to create finished product TIB out: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/transfer-in-bond/tib-out-log')
 }

 return (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Create Finished Goods TIB Out
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    <form onSubmit={handleNext} className="space-y-6">
     {/* Form Fields - Top Section */}
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Transaction Date */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Transaction Date
       </label>
       <div className="relative">
        <input
         type="text"
         name="transactionDate"
         value={formData.transactionDate}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
        <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
       </div>
      </div>

      {/* Source Warehouse */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Source Warehouse
       </label>
       <select
        name="sourceWarehouse"
        value={formData.sourceWarehouse}
        onChange={handleInputChange}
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

      {/* Transfer Type */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Transfer Type
       </label>
       <select
        name="transferType"
        value={formData.transferType}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        <option value="TIB Out To DSP">TIB Out To DSP</option>
        <option value="Other">Other</option>
       </select>
      </div>

      {/* To DSP */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        To DSP
       </label>
       <select
        name="toDSP"
        value={formData.toDSP}
        onChange={handleInputChange}
        disabled={loadingDsps}
        className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingDsps ? 'Loading...' : dsps.length === 0 ? 'No DSPs found' : 'Select a DSP...'}
        </option>
        {dsps.map((dsp) => (
         <option key={dsp.id} value={dsp.id}>
          {dsp.name || 'Unnamed DSP'}
         </option>
        ))}
       </select>
      </div>

      {/* Consignee */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Consignee
       </label>
       <input
        type="text"
        name="consignee"
        value={formData.consignee}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Retaining Ownership */}
      <div className="flex items-center pt-8">
       <label className="flex items-center gap-3 cursor-pointer">
        <input
         type="checkbox"
         name="retainingOwnership"
         checked={formData.retainingOwnership}
         onChange={handleInputChange}
         className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
        />
        <span className="text-txt-secondary font-medium">Retaining Ownership</span>
       </label>
      </div>

      {/* WGL/Ref # */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        WGL/Ref #
       </label>
       <input
        type="text"
        name="wglRefNumber"
        value={formData.wglRefNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* TIB Out Number */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        TIB Out Number
       </label>
       <input
        type="text"
        name="tibOutNumber"
        value={formData.tibOutNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Description, Seal #, Batch Notes */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Description, Seal #, Batch Notes
       </label>
       <input
        type="text"
        name="description"
        value={formData.description}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Total Shipping */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Total Shipping
       </label>
       <input
        type="number"
        name="totalShipping"
        value={formData.totalShipping}
        onChange={handleInputChange}
        step="0.01"
        min="0"
        className="w-full px-4 py-3 input-dark"
       />
      </div>
     </div>

     {/* Product Table */}
     <div className="pt-6 section-divider">
      <h2 className="text-heading text-txt-secondary mb-4">Products</h2>
      
      <div className="overflow-x-auto">
       <table className="min-w-full divide-y divide-border-subtle">
        <thead className="bg-raised">
         <tr>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Product</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Bottling Date (YYMMDD)</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Cases/Mixed Packs In Stock</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Bottles In Stock</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Cases/Mixed Packs Ordered</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Bottles Ordered</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Invoice Cost</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Shipping Cost</th>
         </tr>
        </thead>
        <tbody className="bg-base divide-y divide-border-subtle">
         {loadingProductMasters ? (
          <tr>
           <td colSpan={8} className="px-4 py-8 text-center text-txt-muted">
            Loading products...
           </td>
          </tr>
         ) : productData.length === 0 ? (
          <tr>
           <td colSpan={8} className="px-4 py-8 text-center text-txt-muted">
            No products found.
           </td>
          </tr>
         ) : (
          productData.map((product) => (
           <tr key={product.productId} className="hover:bg-raised/30">
            <td className="px-4 py-3 whitespace-nowrap text-txt-primary text-sm">
             {product.productName}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
             <input
              type="text"
              value={product.bottlingDate}
              onChange={(e) => handleProductChange(product.productId, 'bottlingDate', e.target.value)}
              placeholder="YYMMDD"
              maxLength={6}
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right text-txt-primary text-sm">
             {product.casesInStock || 'N/A'}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right text-txt-primary text-sm">
             {product.bottlesInStock || 0}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.casesOrdered}
              onChange={(e) => handleProductChange(product.productId, 'casesOrdered', e.target.value)}
              step="1"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.bottlesOrdered}
              onChange={(e) => handleProductChange(product.productId, 'bottlesOrdered', e.target.value)}
              step="1"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.invoiceCost}
              onChange={(e) => handleProductChange(product.productId, 'invoiceCost', e.target.value)}
              step="0.01"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.shippingCost}
              onChange={(e) => handleProductChange(product.productId, 'shippingCost', e.target.value)}
              step="0.01"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
           </tr>
          ))
         )}
        </tbody>
       </table>
      </div>
     </div>

     {/* Notes */}
     <div className="pt-6 section-divider">
      <label className="block text-txt-secondary font-semibold mb-2">
       Notes
      </label>
      <textarea
       name="notes"
       value={formData.notes}
       onChange={handleInputChange}
       rows={4}
       className="w-full px-4 py-3 input-dark resize-y"
      />
     </div>

     {/* Action Buttons */}
     <div className="flex justify-start gap-4 pt-6 section-divider">
      <button
       type="submit"
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
      >
       Next
      </button>
      <button
       type="button"
       onClick={handleCancel}
       className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold"
      >
       Cancel
      </button>
     </div>
    </form>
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

export default NewFinishedProductTIBOut
