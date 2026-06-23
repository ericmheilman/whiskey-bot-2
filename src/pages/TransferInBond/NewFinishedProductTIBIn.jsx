import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewFinishedProductTIBIn() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [productMasters, setProductMasters] = useState([])
 const [loadingProductMasters, setLoadingProductMasters] = useState(false)
 const [mixedProductMasters, setMixedProductMasters] = useState([])
 const [loadingMixedProductMasters, setLoadingMixedProductMasters] = useState(false)

 const [formData, setFormData] = useState({
  transferDate: new Date().toLocaleString('en-US', { 
   month: 'numeric', 
   day: 'numeric', 
   year: 'numeric', 
   hour: 'numeric', 
   minute: '2-digit',
   hour12: true 
  }),
  dsp: '',
  bblRefNumber: '',
  tibNumber: '9',
  tibNumberText: '',
  poNumber: '',
  description: '',
  sealNumber: '',
  batchNotes: '',
  reason: ''
 })

 const [products, setProducts] = useState([])
 const [mixedProducts, setMixedProducts] = useState([])

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadDsps()
   loadProductMasters()
   loadMixedProductMasters()
  }
 }, [userId])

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

 const loadMixedProductMasters = async () => {
  if (!userId) {
   setLoadingMixedProductMasters(false)
   return
  }
  try {
   setLoadingMixedProductMasters(true)
   const items = await dynamoDBService.scanTable('mixed_product_masters', userId).catch(() => [])
   items.sort((a, b) => {
    const orderA = a.sortOrder || 999
    const orderB = b.sortOrder || 999
    if (orderA !== orderB) return orderA - orderB
    return (a.name || '').localeCompare(b.name || '')
   })
   setMixedProductMasters(items)
  } catch (err) {
   console.error('Error loading mixed product masters:', err)
   setMixedProductMasters([])
  } finally {
   setLoadingMixedProductMasters(false)
  }
 }

 const handleInputChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: value
  }))
 }

 const handleAddProduct = () => {
  const newProduct = {
   id: crypto.randomUUID(),
   product: '',
   lotNumber: '',
   cases: '',
   bottles: '',
   totalValue: ''
  }
  setProducts([...products, newProduct])
 }

 const handleProductChange = (id, field, value) => {
  setProducts(prev => prev.map(product => {
   if (product.id === id) {
    const updated = { ...product, [field]: value }
    // Calculate total value if cases or bottles change
    if (field === 'cases' || field === 'bottles') {
     // This would need product master data to calculate properly
     // For now, just update the field
    }
    return updated
   }
   return product
  }))
 }

 const handleDeleteProduct = (id) => {
  setProducts(prev => prev.filter(product => product.id !== id))
 }

 const handleAddMixedProduct = () => {
  const newMixedProduct = {
   id: crypto.randomUUID(),
   mixedProduct: '',
   lotNumber: '',
   packages: '',
   totalValue: ''
  }
  setMixedProducts([...mixedProducts, newMixedProduct])
 }

 const handleMixedProductChange = (id, field, value) => {
  setMixedProducts(prev => prev.map(mixedProduct => {
   if (mixedProduct.id === id) {
    return { ...mixedProduct, [field]: value }
   }
   return mixedProduct
  }))
 }

 const handleDeleteMixedProduct = (id) => {
  setMixedProducts(prev => prev.filter(mixedProduct => mixedProduct.id !== id))
 }

 const handleSubmit = async (e) => {
  e.preventDefault()

  if (!userId) {
   alert('You must be signed in to create finished product TIB in records.')
   return
  }

  if (products.length === 0 && mixedProducts.length === 0) {
   alert('Please add at least one product or mixed product.')
   return
  }

  try {
   const tibInData = {
    id: crypto.randomUUID(),
    type: 'Finished Product TIB In',
    transferDate: formData.transferDate,
    dsp: formData.dsp,
    bblRefNumber: formData.bblRefNumber || '',
    tibNumber: formData.tibNumber,
    tibNumberText: formData.tibNumberText || '',
    poNumber: formData.poNumber || '',
    description: formData.description || '',
    sealNumber: formData.sealNumber || '',
    batchNotes: formData.batchNotes || '',
    reason: formData.reason || '',
    products: products.map(product => ({
     ...product,
     cases: parseFloat(product.cases || 0),
     bottles: parseFloat(product.bottles || 0),
     totalValue: parseFloat(product.totalValue || 0)
    })),
    mixedProducts: mixedProducts.map(mixedProduct => ({
     ...mixedProduct,
     packages: parseFloat(mixedProduct.packages || 0),
     totalValue: parseFloat(mixedProduct.totalValue || 0)
    })),
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_in_logs', tibInData, userId)

   alert('Finished product TIB in record created successfully!')
   navigate('/transfer-in-bond/tib-in-log')
  } catch (err) {
   console.error('Error creating finished product TIB in:', err)
   alert(`Failed to create finished product TIB in: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/transfer-in-bond/tib-in-log')
 }

 return (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     TIB In Finished Product
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
     {/* Warning Message */}
     <div className="bg-red-500/10 border border-red-500/30 rounded-button p-4">
      <p className="text-sm text-red-400 font-medium">
       Don't forget to change the Transfer Date if the Receipt Date is in the past.
      </p>
     </div>

     {/* Form Fields */}
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Transfer Date/Time */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Transfer Date/Time
       </label>
       <div className="relative">
        <input
         type="text"
         name="transferDate"
         value={formData.transferDate}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
        <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
       </div>
      </div>

      {/* DSP */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        DSP
       </label>
       <select
        name="dsp"
        value={formData.dsp}
        onChange={handleInputChange}
        disabled={loadingDsps}
        className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingDsps ? 'Loading...' : dsps.length === 0 ? 'No DSPs found' : 'Select DSP...'}
        </option>
        {dsps.map((dsp) => (
         <option key={dsp.id} value={dsp.id}>
          {dsp.name || 'Unnamed DSP'}
         </option>
        ))}
       </select>
      </div>

      {/* BBL/Ref# */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        BBL/Ref#
       </label>
       <input
        type="text"
        name="bblRefNumber"
        value={formData.bblRefNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* TIB # */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        TIB #
       </label>
       <input
        type="text"
        name="tibNumber"
        value={formData.tibNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* TIB Number */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        TIB Number
       </label>
       <input
        type="text"
        name="tibNumberText"
        value={formData.tibNumberText}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* PO # */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        PO #
       </label>
       <input
        type="text"
        name="poNumber"
        value={formData.poNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Description */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Description
       </label>
       <input
        type="text"
        name="description"
        value={formData.description}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Seal # */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Seal #
       </label>
       <input
        type="text"
        name="sealNumber"
        value={formData.sealNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Batch Notes */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Batch Notes
       </label>
       <input
        type="text"
        name="batchNotes"
        value={formData.batchNotes}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Reason */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2 flex items-center gap-2">
        Reason
        <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
       </label>
       <select
        name="reason"
        value={formData.reason}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        <option value="">Select reason...</option>
        <option value="Purchase">Purchase</option>
        <option value="Contract Storage">Contract Storage</option>
        <option value="Transfer">Transfer</option>
        <option value="Other">Other</option>
       </select>
      </div>
     </div>

     {/* Note about Product Masters */}
     <div className="bg-raised border border-border rounded-button p-4">
      <p className="text-sm text-txt-muted">
       New Product Masters may need to be created.
      </p>
     </div>

     {/* Product Table Section */}
     <div className="pt-6 section-divider">
      <div className="flex items-center justify-between mb-4">
       <h2 className="text-heading text-txt-secondary">Products</h2>
       <button
        type="button"
        onClick={handleAddProduct}
        className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold flex items-center gap-2"
       >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add Product
       </button>
      </div>

      {/* Product Table */}
      <div className="overflow-x-auto">
       <table className="min-w-full divide-y divide-border-subtle">
        <thead className="bg-raised">
         <tr>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Cmd</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Product</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Lot Number (FINISHES)</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Cases</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Bottles</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Total $ Value</th>
         </tr>
        </thead>
        <tbody className="bg-base divide-y divide-border-subtle">
         {products.length === 0 ? (
          <tr>
           <td colSpan={6} className="px-4 py-8 text-center text-txt-muted">
            No products added. Click "+ Add Product" to add a product.
           </td>
          </tr>
         ) : (
          products.map((product) => (
           <tr key={product.id} className="hover:bg-raised/30">
            <td className="px-4 py-3 whitespace-nowrap">
             <button
              type="button"
              onClick={() => handleDeleteProduct(product.id)}
              className="text-red-400 hover:text-red-300 text-xs font-medium"
              title="Delete"
             >
              X
             </button>
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
             <select
              value={product.product}
              onChange={(e) => handleProductChange(product.id, 'product', e.target.value)}
              disabled={loadingProductMasters}
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50 disabled:bg-base/20 disabled:cursor-not-allowed"
             >
              <option value="">Select Product...</option>
              {productMasters.map((pm) => (
               <option key={pm.id} value={pm.id}>
                {pm.name || 'Unnamed Product'}
               </option>
              ))}
             </select>
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
             <input
              type="text"
              value={product.lotNumber}
              onChange={(e) => handleProductChange(product.id, 'lotNumber', e.target.value)}
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.cases}
              onChange={(e) => handleProductChange(product.id, 'cases', e.target.value)}
              step="1"
              min="0"
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.bottles}
              onChange={(e) => handleProductChange(product.id, 'bottles', e.target.value)}
              step="1"
              min="0"
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={product.totalValue}
              onChange={(e) => handleProductChange(product.id, 'totalValue', e.target.value)}
              step="0.01"
              min="0"
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
           </tr>
          ))
         )}
        </tbody>
       </table>
      </div>
     </div>

     {/* Note about Mixed Product Masters */}
     <div className="pt-6 section-divider">
      <div className="bg-raised border border-border rounded-button p-4 mb-4">
       <p className="text-sm text-txt-muted">
        New Mixed Product Masters may need to be created.
       </p>
      </div>

      {/* Mixed Product Table Section */}
      <div className="flex items-center justify-between mb-4">
       <h2 className="text-heading text-txt-secondary">Mixed Products</h2>
       <button
        type="button"
        onClick={handleAddMixedProduct}
        className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold flex items-center gap-2"
       >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add Mixed Product
       </button>
      </div>

      {/* Mixed Product Table */}
      <div className="overflow-x-auto">
       <table className="min-w-full divide-y divide-border-subtle">
        <thead className="bg-raised">
         <tr>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Cmd</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Mixed Product</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Lot Number (FINISHES)</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Packages</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Total $ Value</th>
         </tr>
        </thead>
        <tbody className="bg-base divide-y divide-border-subtle">
         {mixedProducts.length === 0 ? (
          <tr>
           <td colSpan={5} className="px-4 py-8 text-center text-txt-muted">
            No mixed products added. Click "+ Add Mixed Product" to add a mixed product.
           </td>
          </tr>
         ) : (
          mixedProducts.map((mixedProduct) => (
           <tr key={mixedProduct.id} className="hover:bg-raised/30">
            <td className="px-4 py-3 whitespace-nowrap">
             <button
              type="button"
              onClick={() => handleDeleteMixedProduct(mixedProduct.id)}
              className="text-red-400 hover:text-red-300 text-xs font-medium"
              title="Delete"
             >
              X
             </button>
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
             <select
              value={mixedProduct.mixedProduct}
              onChange={(e) => handleMixedProductChange(mixedProduct.id, 'mixedProduct', e.target.value)}
              disabled={loadingMixedProductMasters}
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50 disabled:bg-base/20 disabled:cursor-not-allowed"
             >
              <option value="">Select Mixed Product...</option>
              {mixedProductMasters.map((mpm) => (
               <option key={mpm.id} value={mpm.id}>
                {mpm.name || 'Unnamed Mixed Product'}
               </option>
              ))}
             </select>
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
             <input
              type="text"
              value={mixedProduct.lotNumber}
              onChange={(e) => handleMixedProductChange(mixedProduct.id, 'lotNumber', e.target.value)}
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={mixedProduct.packages}
              onChange={(e) => handleMixedProductChange(mixedProduct.id, 'packages', e.target.value)}
              step="1"
              min="0"
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={mixedProduct.totalValue}
              onChange={(e) => handleMixedProductChange(mixedProduct.id, 'totalValue', e.target.value)}
              step="0.01"
              min="0"
              className="w-full px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
           </tr>
          ))
         )}
        </tbody>
       </table>
      </div>
     </div>

     {/* Warning Message */}
     <div className="pt-6 section-divider">
      <div className="bg-red-500/10 border border-red-500/30 rounded-button p-4 mb-4">
       <p className="text-sm text-red-400 font-medium">
        Please ensure the entries above are correct prior to clicking next. Navigating back is not supported.
       </p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-start gap-4">
       <button
        type="submit"
        className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
       >
        Submit
       </button>
       <button
        type="button"
        onClick={handleCancel}
        className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold"
       >
        Cancel
       </button>
      </div>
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

export default NewFinishedProductTIBIn
