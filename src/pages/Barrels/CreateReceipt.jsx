import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function CreateReceipt() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const returnPath = location.state?.returnPath || '/barrels/new-fill'

 const [vendors, setVendors] = useState([])
 const [loadingVendors, setLoadingVendors] = useState(false)
 const [warehouses, setWarehouses] = useState([])
 const [loadingWarehouses, setLoadingWarehouses] = useState(false)
 const [rawMaterials, setRawMaterials] = useState([])
 const [loadingRawMaterials, setLoadingRawMaterials] = useState(false)
 const [searchQuery, setSearchQuery] = useState('')
 const [filteredRawMaterials, setFilteredRawMaterials] = useState([])

 const [formData, setFormData] = useState({
 timestamp: new Date().toLocaleString('en-US', { 
 month: 'numeric', 
 day: 'numeric', 
 year: 'numeric', 
 hour: 'numeric', 
 minute: '2-digit',
 hour12: true 
 }),
 vendor: '',
 rawMaterial: '',
 rawMaterialName: '',
 warehouse: '',
 quantityReceived: '0.00',
 lotNumber: '',
 expirationDate: '',
 materialCost: '',
 unitCost: '',
 shippingCost: '',
 totalTax: '',
 poNumber: '',
 bolReference: '',
 receiptNumber: '',
 notes: ''
 })

 // Load vendors, warehouses, and raw materials
 useEffect(() => {
 if (userId) {
 loadVendors()
 loadWarehouses()
 loadRawMaterials()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadVendors()
 loadWarehouses()
 loadRawMaterials()
 }
 }, 1000)
 return () => clearTimeout(timer)
 }
 }, [userId])

 // Filter raw materials based on search query
 useEffect(() => {
 if (searchQuery.trim() === '') {
 setFilteredRawMaterials([])
 } else {
 const filtered = rawMaterials.filter(rm => 
 (rm.name || '').toLowerCase().includes(searchQuery.toLowerCase())
 )
 setFilteredRawMaterials(filtered)
 }
 }, [searchQuery, rawMaterials])

 const loadVendors = async () => {
 if (!userId) return
 try {
 setLoadingVendors(true)
 const items = await dynamoDBService.scanTable('vendors', userId).catch(() => [])
 items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
 setVendors(items)
 } catch (err) {
 console.error('Error loading vendors:', err)
 setVendors([])
 } finally {
 setLoadingVendors(false)
 }
 }

 const loadWarehouses = async () => {
 if (!userId) return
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

 const loadRawMaterials = async () => {
 if (!userId) return
 try {
 setLoadingRawMaterials(true)
 const items = await dynamoDBService.scanTable('raw_materials', userId).catch(() => [])
 items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
 setRawMaterials(items)
 } catch (err) {
 console.error('Error loading raw materials:', err)
 setRawMaterials([])
 } finally {
 setLoadingRawMaterials(false)
 }
 }

 const handleInputChange = (e) => {
 const { name, value } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: value
 }))
 }

 const handleRawMaterialSelect = (material) => {
 setFormData(prev => ({
 ...prev,
 rawMaterial: material.id,
 rawMaterialName: material.name
 }))
 setSearchQuery(material.name)
 setFilteredRawMaterials([])
 }

 const calculateTotalCost = () => {
 const material = parseFloat(formData.materialCost) || 0
 const shipping = parseFloat(formData.shippingCost) || 0
 const tax = parseFloat(formData.totalTax) || 0
 return (material + shipping + tax).toFixed(2)
 }

 const handleReceiveMore = async (e) => {
 e.preventDefault()
 // Save receipt and stay on page
 await saveReceipt()
 // Reset form but keep vendor and warehouse
 setFormData(prev => ({
 ...prev,
 rawMaterial: '',
 quantityReceived: '0.00',
 lotNumber: '',
 expirationDate: '',
 materialCost: '',
 unitCost: '',
 shippingCost: '',
 totalTax: '',
 poNumber: '',
 bolReference: '',
 receiptNumber: '',
 notes: ''
 }))
 setSearchQuery('')
 }

 const handleReceiveAndDone = async (e) => {
 e.preventDefault()
 await saveReceipt()
 navigate(returnPath, { state: { fromCreateReceipt: true } })
 }

 const handleCancel = () => {
 navigate(returnPath)
 }

 const saveReceipt = async () => {
 if (!userId) {
 alert('You must be signed in to save receipts.')
 return
 }
 try {
 const receiptData = {
 id: crypto.randomUUID(),
 timestamp: formData.timestamp,
 vendor: formData.vendor,
 rawMaterial: formData.rawMaterial,
 rawMaterialName: formData.rawMaterialName || '',
 warehouse: formData.warehouse,
 quantityReceived: parseFloat(formData.quantityReceived) || 0,
 lotNumber: formData.lotNumber || '',
 expirationDate: formData.expirationDate || '',
 materialCost: parseFloat(formData.materialCost) || 0,
 unitCost: parseFloat(formData.unitCost) || 0,
 shippingCost: parseFloat(formData.shippingCost) || 0,
 totalTax: parseFloat(formData.totalTax) || 0,
 totalCost: parseFloat(calculateTotalCost()) || 0,
 poNumber: formData.poNumber || '',
 bolReference: formData.bolReference || '',
 receiptNumber: formData.receiptNumber || '',
 notes: formData.notes || '',
 createdAt: new Date().toISOString()
 }
 await dynamoDBService.putItem('receipts', receiptData, userId)
 console.log('Receipt saved successfully')
 } catch (error) {
 console.error('Error saving receipt:', error)
 alert(`Failed to save receipt: ${error.message}`)
 throw error
 }
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Create Receipt
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form className="space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 {/* Left Column */}
 <div className="space-y-6">
 {/* Timestamp */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Timestamp
 </label>
 <div className="relative">
 <input
 type="text"
 name="timestamp"
 value={formData.timestamp}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex gap-2">
 <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </div>
 </div>
 </div>

 {/* Vendor */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Vendor
 </label>
 <div className="flex gap-2">
 <select
 name="vendor"
 value={formData.vendor}
 onChange={handleInputChange}
 disabled={loadingVendors}
 className="flex-1 px-4 py-3 input-dark disabled:bg-gray-100"
 >
 <option value="">Select Vendor...</option>
 {vendors.map((vendor) => (
 <option key={vendor.id} value={vendor.id}>
 {vendor.name || 'Unnamed Vendor'}
 </option>
 ))}
 </select>
 </div>
 <a href="/settings/vendors" className="text-sm text-blue-600 hover:text-blue-800 mt-1 inline-block">
 Add New
 </a>
 </div>

 {/* Raw Material */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Raw Material
 </label>
 <div className="relative">
 <textarea
 name="rawMaterialSearch"
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 placeholder={loadingRawMaterials ? "Loading raw materials..." : "Search raw materials..."}
 rows="3"
 disabled={loadingRawMaterials}
 className="w-full px-4 py-3 input-dark resize-y disabled:bg-gray-100"
 />
 {loadingRawMaterials && (
 <div className="absolute right-3 top-3">
 <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-accent-gold"></div>
 </div>
 )}
 {!loadingRawMaterials && filteredRawMaterials.length > 0 && (
 <div className="absolute z-10 w-full mt-1 bg-raised border border-border rounded-button max-h-60 overflow-y-auto">
 {filteredRawMaterials.map((material) => (
 <button
 key={material.id}
 type="button"
 onClick={() => handleRawMaterialSelect(material)}
 className="w-full px-4 py-2 text-left hover:bg-base/20 text-txt-primary"
 >
 {material.name || 'Unnamed Material'}
 </button>
 ))}
 </div>
 )}
 {!loadingRawMaterials && searchQuery && filteredRawMaterials.length === 0 && (
 <div className="absolute z-10 w-full mt-1 bg-raised border border-border rounded-button p-4 text-txt-muted text-sm">
 No raw materials found matching "{searchQuery}"
 </div>
 )}
 </div>
 {formData.rawMaterialName && (
 <div className="mt-2 text-sm text-txt-muted">
 Selected: <span className="font-semibold">{formData.rawMaterialName}</span>
 </div>
 )}
 </div>

 {/* Warehouse */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Warehouse
 </label>
 <select
 name="warehouse"
 value={formData.warehouse}
 onChange={handleInputChange}
 disabled={loadingWarehouses}
 className="w-full px-4 py-3 input-dark disabled:bg-gray-100"
 >
 <option value="">Select Warehouse...</option>
 {warehouses.map((warehouse) => (
 <option key={warehouse.id} value={warehouse.id}>
 {warehouse.name || 'Unnamed Warehouse'}
 </option>
 ))}
 </select>
 </div>

 {/* Quantity Received */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Quantity Received
 </label>
 <input
 type="number"
 name="quantityReceived"
 value={formData.quantityReceived}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Lot Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Lot Number
 </label>
 <input
 type="text"
 name="lotNumber"
 value={formData.lotNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Expiration Date */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Expiration Date
 </label>
 <div className="relative">
 <input
 type="date"
 name="expirationDate"
 value={formData.expirationDate}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
 <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 </div>
 </div>
 </div>

 {/* Material Cost */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Material Cost ($)
 </label>
 <input
 type="number"
 name="materialCost"
 value={formData.materialCost}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Unit Cost */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Unit Cost ($)
 </label>
 <input
 type="number"
 name="unitCost"
 value={formData.unitCost}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Shipping Cost */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Shipping Cost ($)
 </label>
 <input
 type="number"
 name="shippingCost"
 value={formData.shippingCost}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Total Tax */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Total Tax ($)
 </label>
 <input
 type="number"
 name="totalTax"
 value={formData.totalTax}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Notes */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Notes
 </label>
 <textarea
 name="notes"
 value={formData.notes}
 onChange={handleInputChange}
 rows="4"
 className="w-full px-4 py-3 input-dark resize-y"
 />
 </div>
 </div>

 {/* Right Column */}
 <div className="space-y-6">
 {/* PO Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 PO Number
 </label>
 <input
 type="text"
 name="poNumber"
 value={formData.poNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* BOL/Reference */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 BOL/Reference
 </label>
 <input
 type="text"
 name="bolReference"
 value={formData.bolReference}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Receipt Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Receipt Number
 </label>
 <input
 type="text"
 name="receiptNumber"
 value={formData.receiptNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Total Cost - positioned to align with Notes */}
 <div className="mt-auto" style={{ paddingTop: '16rem' }}>
 <label className="block text-txt-secondary font-semibold mb-2">
 Total Cost ($)
 </label>
 <input
 type="text"
 value={calculateTotalCost()}
 readOnly
 className="w-full px-4 py-3 bg-base/20 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 </div>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-4 pt-6 section-divider">
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold "
 >
 Cancel
 </button>
 <button
 type="button"
 onClick={handleReceiveMore}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Receive More
 </button>
 <button
 type="button"
 onClick={handleReceiveAndDone}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Receive and Done
 </button>
 </div>
 </form>
 </div>

 {/* Help Button - Bottom Right */}
 <div className="fixed bottom-6 right-6">
 <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center">
 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </button>
 </div>
 </div>
 )
}

export default CreateReceipt

