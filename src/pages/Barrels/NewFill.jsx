import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewFill() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()

 // Tanks state
 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)

 const emptyBarrelStock = [
 'New 30 G (-14 on-hand)',
 'Used 53 G (25 on-hand)',
 'New 53 G (10 on-hand)',
 'Used 30 G (5 on-hand)'
 ]

 const barrelTypes = ['New', 'Used']

 const warehouses = [
 'Default Warehouse',
 'Main Warehouse',
 'Secondary Warehouse',
 'Cold Storage'
 ]

 const owners = [
 'Owner 1',
 'Owner 2',
 'Owner 3'
 ]

 const [formData, setFormData] = useState({
 timestamp: new Date().toLocaleString('en-US', { 
 month: 'numeric', 
 day: 'numeric', 
 year: 'numeric', 
 hour: 'numeric', 
 minute: '2-digit',
 hour12: true 
 }),
 sourceTank: '',
 emptyBarrelStock: '',
 anticipatedUse: '',
 startBarrelNumber: '911',
 barrelQty: '0',
 lotIdentificationNo: '26A06',
 suffix: 'N/A',
 internalLotName: '',
 cooperageSize: '',
 cooperageUnit: 'gallons',
 typeOfBarrels: 'New',
 temperature: '60.0',
 temperatureUnit: 'F',
 observedPFABV: '',
 pfABVUnit: 'proof',
 location: '',
 assignRackhouseSlots: false,
 notes: '',
 gaugingMethod: 'volume',
 owner: ''
 })

 const [barrelAttributes, setBarrelAttributes] = useState({
 charred: false,
 recharred: false,
 plain: false,
 paraffined: false,
 glued: false,
 reused: false,
 steamedSoaked: false
 })

 const [consumableMaterials, setConsumableMaterials] = useState([])
 const [availableRawMaterials, setAvailableRawMaterials] = useState([])
 const [loadingRawMaterials, setLoadingRawMaterials] = useState(false)
 const [selectedRawMaterial, setSelectedRawMaterial] = useState('')
 const [unitMultiplier, setUnitMultiplier] = useState('1.00')
 const [loadingReceipts, setLoadingReceipts] = useState(false)
 const [errors, setErrors] = useState({})

 const handleInputChange = (e) => {
 const { name, value, type, checked } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: type === 'checkbox' ? checked : value
 }))
 
 // Clear error for this field when user starts typing
 if (errors[name]) {
 setErrors(prev => {
 const newErrors = { ...prev }
 delete newErrors[name]
 return newErrors
 })
 }
 }

 const handleBarrelAttributeChange = (e) => {
 const { name, checked } = e.target
 setBarrelAttributes(prev => ({
 ...prev,
 [name]: checked
 }))
 }

 const handleSuffixClick = (suffix) => {
 setFormData(prev => ({
 ...prev,
 suffix
 }))
 }

 const validateForm = () => {
 const newErrors = {}
 
 // Barrel Qty must be greater than zero
 const barrelQty = parseFloat(formData.barrelQty) || 0
 if (barrelQty <= 0) {
 newErrors.barrelQty = 'Barrel quantity must be greater than zero'
 }
 
 // Cooperage size must be greater than zero
 const cooperageSize = parseFloat(formData.cooperageSize) || 0
 if (cooperageSize <= 0) {
 newErrors.cooperageSize = 'Cooperage size must be greater than zero'
 }
 
 // Observed proofs must be between 1 and 200 (only validate if unit is proof and value is provided)
 if (formData.pfABVUnit === 'proof' && formData.observedPFABV) {
 const observedProof = parseFloat(formData.observedPFABV)
 if (isNaN(observedProof) || observedProof < 1 || observedProof > 200) {
 newErrors.observedPFABV = 'Observed proof must be between 1 and 200'
 }
 }
 
 setErrors(newErrors)
 const isValid = Object.keys(newErrors).length === 0
 
 // Scroll to first error if validation failed
 if (!isValid) {
 setTimeout(() => {
 const firstErrorField = Object.keys(newErrors)[0]
 if (firstErrorField) {
 const element = document.querySelector(`[name="${firstErrorField}"]`)
 if (element) {
 element.scrollIntoView({ behavior: 'smooth', block: 'center' })
 element.focus()
 }
 }
 }, 100)
 }
 
 return isValid
 }

 const handleNext = (e) => {
 e.preventDefault()
 
 // Validate form before proceeding
 if (!validateForm()) {
 return
 }
 
 // Navigate to Step 2 with form data
 navigate('/barrels/new-fill/step-2', {
 state: {
 step1Data: {
 formData,
 barrelAttributes,
 consumableMaterials
 }
 }
 })
 }

 const handleCancel = () => {
 navigate('/barrels/fill-barrels')
 }

 const handleEnterReceipt = () => {
 navigate('/barrels/create-receipt', { 
 state: { 
 returnPath: '/barrels/new-fill',
 fromNewFill: true
 } 
 })
 }


 const suffixOptions = ['N/A', '0A', '0B', '0C', '0D']

 // Load raw materials, tanks, and receipts from database
 useEffect(() => {
 if (userId) {
 loadRawMaterials()
 loadTanks()
 loadReceipts()
 } else {
 const timer = setTimeout(() => {
 if (userId) {
 loadRawMaterials()
 loadTanks()
 loadReceipts()
 } else {
 setLoadingRawMaterials(false)
 setLoadingTanks(false)
 setLoadingReceipts(false)
 }
 }, 1000)
 return () => clearTimeout(timer)
 }
 }, [userId])

 // Reload receipts when returning from CreateReceipt page
 useEffect(() => {
 if (location.state?.fromCreateReceipt && userId) {
 loadReceipts()
 }
 }, [location.state, userId])

 const loadRawMaterials = async () => {
 if (!userId) {
 console.warn('[loadRawMaterials] Cannot load: userId is missing')
 setLoadingRawMaterials(false)
 setAvailableRawMaterials([])
 return
 }
 try {
 setLoadingRawMaterials(true)
 console.log('[loadRawMaterials] Starting load for userId:', userId)
 const items = await dynamoDBService.scanTable('raw_materials', userId)
 console.log('[loadRawMaterials] Received items:', items?.length || 0, 'items', items)
 
 if (!items || items.length === 0) {
 console.warn('[loadRawMaterials] No raw materials found')
 setAvailableRawMaterials([])
 setLoadingRawMaterials(false)
 return
 }
 
 // Sort by name
 const sortedItems = [...items].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
 console.log('[loadRawMaterials] Setting', sortedItems.length, 'sorted items')
 setAvailableRawMaterials(sortedItems)
 setLoadingRawMaterials(false)
 console.log('[loadRawMaterials] Load complete')
 } catch (err) {
 console.error('[loadRawMaterials] Error:', err)
 setAvailableRawMaterials([])
 setLoadingRawMaterials(false)
 }
 }

 const loadTanks = async () => {
 if (!userId) {
 console.warn('[loadTanks] Cannot load: userId is missing')
 setLoadingTanks(false)
 setTanks([])
 return
 }
 try {
 setLoadingTanks(true)
 console.log('[loadTanks] Starting load for userId:', userId)
 const items = await dynamoDBService.scanTable('tanks', userId)
 console.log('[loadTanks] Received items:', items?.length || 0, 'items', items)
 
 if (!items || items.length === 0) {
 console.warn('[loadTanks] No tanks found')
 setTanks([])
 setLoadingTanks(false)
 return
 }
 
 // Sort by sortOrder, then by name
 const sortedItems = [...items].sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.name || '').localeCompare(b.name || '')
 })
 console.log('[loadTanks] Setting', sortedItems.length, 'sorted items')
 setTanks(sortedItems)
 setLoadingTanks(false)
 console.log('[loadTanks] Load complete')
 } catch (err) {
 console.error('[loadTanks] Error:', err)
 setTanks([])
 setLoadingTanks(false)
 }
 }

 const loadReceipts = async () => {
 if (!userId) {
 console.warn('[loadReceipts] Cannot load: userId is missing')
 setLoadingReceipts(false)
 return
 }
 try {
 setLoadingReceipts(true)
 console.log('[loadReceipts] Starting load for userId:', userId)
 
 // Load raw materials if not already loaded (for unit of measurement)
 let rawMaterialsForUnits = availableRawMaterials
 if (rawMaterialsForUnits.length === 0) {
 try {
 rawMaterialsForUnits = await dynamoDBService.scanTable('raw_materials', userId)
 } catch (err) {
 console.warn('[loadReceipts] Could not load raw materials for units:', err)
 }
 }
 
 const receipts = await dynamoDBService.scanTable('receipts', userId)
 console.log('[loadReceipts] Received receipts:', receipts?.length || 0, 'receipts', receipts)
 
 if (!receipts || receipts.length === 0) {
 console.warn('[loadReceipts] No receipts found')
 setConsumableMaterials([])
 setLoadingReceipts(false)
 return
 }
 
 // Get warehouse names for display
 const warehouseMap = new Map()
 try {
 const warehouses = await dynamoDBService.scanTable('warehouses', userId)
 warehouses.forEach(w => warehouseMap.set(w.id, w.name || 'Unknown Warehouse'))
 } catch (err) {
 console.warn('[loadReceipts] Could not load warehouses:', err)
 }
 
 // Get raw material details for unit of measurement
 const rawMaterialMap = new Map()
 rawMaterialsForUnits.forEach(rm => {
 rawMaterialMap.set(rm.id, {
 unit: rm.unitOfMeas || rm.measurementUnit || '',
 name: rm.name || 'Unnamed Material'
 })
 })
 
 // Convert receipts to consumable materials format
 const materials = receipts.map(receipt => {
 const rawMaterial = rawMaterialMap.get(receipt.rawMaterial) || { 
 unit: '', 
 name: receipt.rawMaterialName || 'Unknown Material' 
 }
 const warehouseName = warehouseMap.get(receipt.warehouse) || receipt.warehouse || 'Unknown Warehouse'
 
 // Format lot number with expiration date if available
 let lotDisplay = receipt.lotNumber || ''
 if (receipt.expirationDate) {
 const expDate = new Date(receipt.expirationDate)
 const formattedDate = expDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
 lotDisplay = lotDisplay ? `${lotDisplay} / ${formattedDate}` : formattedDate
 }
 
 return {
 id: receipt.id,
 receiptId: receipt.id, // Keep receipt ID for reference
 material: rawMaterial.name,
 rawMaterialId: receipt.rawMaterial,
 lotNumber: lotDisplay,
 warehouse: warehouseName,
 warehouseId: receipt.warehouse,
 unit: rawMaterial.unit,
 inventoryUnits: receipt.quantityReceived || 0,
 unitsConsumed: 0, // Start with 0, user can edit
 costPerUnit: receipt.unitCost || 0,
 totalCost: 0 // Will be calculated based on unitsConsumed
 }
 })
 
 // Sort by material name, then by timestamp (newest first)
 materials.sort((a, b) => {
 const nameCompare = (a.material || '').localeCompare(b.material || '')
 if (nameCompare !== 0) return nameCompare
 return 0 // Keep original order if names are the same
 })
 
 console.log('[loadReceipts] Setting', materials.length, 'consumable materials from receipts')
 setConsumableMaterials(materials)
 setLoadingReceipts(false)
 console.log('[loadReceipts] Load complete')
 } catch (err) {
 console.error('[loadReceipts] Error:', err)
 setConsumableMaterials([])
 setLoadingReceipts(false)
 }
 }

 const handleAddRawMaterial = () => {
 if (!selectedRawMaterial) {
 alert('Please select a raw material to add')
 return
 }
 
 const material = availableRawMaterials.find(rm => rm.id === selectedRawMaterial)
 if (!material) {
 alert('Selected raw material not found')
 return
 }
 
 // Check if material is already added (by rawMaterialId for receipts, or id for manually added)
 if (consumableMaterials.some(rm => rm.rawMaterialId === material.id || rm.id === material.id)) {
 alert('This raw material is already in the list')
 return
 }
 
 // Add raw material to the list
 const newMaterial = {
 id: material.id,
 material: material.name || 'Unnamed Material',
 lotNumber: '',
 warehouse: '',
 unit: material.unitOfMeas || material.measurementUnit || '',
 inventoryUnits: 0,
 unitsConsumed: 0,
 costPerUnit: material.costPerUnit || 0,
 totalCost: 0
 }
 
 setConsumableMaterials([...consumableMaterials, newMaterial])
 setSelectedRawMaterial('')
 }

 const handleUnitsConsumedChange = (index, value) => {
 const updatedMaterials = [...consumableMaterials]
 const material = updatedMaterials[index]
 const unitsConsumed = parseFloat(value) || 0
 const costPerUnit = material.costPerUnit || 0
 const totalCost = unitsConsumed * costPerUnit
 
 material.unitsConsumed = unitsConsumed
 material.totalCost = totalCost
 
 setConsumableMaterials(updatedMaterials)
 }

 const formatNumber = (num, decimals = 2) => {
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Fill Barrels: Step 1
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form onSubmit={handleNext} className="space-y-8">
 {/* Main Form Fields */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

 {/* Source Tank */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Source Tank
 </label>
 <div className="flex gap-2">
 <select
 name="sourceTank"
 value={formData.sourceTank}
 onChange={handleInputChange}
 className="flex-1 px-4 py-3 input-dark"
 disabled={loadingTanks}
 >
 <option value="">{loadingTanks ? 'Loading tanks...' : 'Select source tank...'}</option>
 {tanks.map((tank) => {
 const capacity = tank.capacity || 0
 const capacityUnit = tank.capacityUnit || 'Gal'
 const displayName = `${tank.name || 'Unnamed Tank'} (${capacity} ${capacityUnit})`
 return (
 <option key={tank.id} value={tank.id}>
 {displayName}
 </option>
 )
 })}
 </select>
 <button
 type="button"
 className="px-4 py-3 bg-raised text-txt-secondary rounded-button hover:bg-raised transition-colors font-medium"
 >
 Cut Proof
 </button>
 </div>
 </div>

 {/* Empty Barrel Stock */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Empty Barrel Stock
 </label>
 <select
 name="emptyBarrelStock"
 value={formData.emptyBarrelStock}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 >
 <option value="">Select barrel stock...</option>
 {emptyBarrelStock.map((stock) => (
 <option key={stock} value={stock}>
 {stock}
 </option>
 ))}
 </select>
 </div>

 {/* Anticipated Use */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Anticipated Use
 </label>
 <input
 type="text"
 name="anticipatedUse"
 value={formData.anticipatedUse}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Start Barrel # */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Start Barrel #
 </label>
 <input
 type="text"
 name="startBarrelNumber"
 value={formData.startBarrelNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Barrel Qty */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Barrel Qty
 </label>
 <input
 type="number"
 name="barrelQty"
 value={formData.barrelQty}
 onChange={handleInputChange}
 min="0"
 step="1"
 className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.barrelQty 
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
 />
 {errors.barrelQty && (
 <p className="mt-1 text-sm text-red-400">{errors.barrelQty}</p>
 )}
 </div>

 {/* Lot Identification No. */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Lot Identification No.
 </label>
 <input
 type="text"
 name="lotIdentificationNo"
 value={formData.lotIdentificationNo}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 <div className="mt-2 flex gap-2">
 <span className="text-sm text-txt-muted">Suffix:</span>
 {suffixOptions.map((suffix) => (
 <button
 key={suffix}
 type="button"
 onClick={() => handleSuffixClick(suffix)}
 className={`px-3 py-1 text-sm rounded transition-colors ${
 formData.suffix === suffix
 ? 'bg-blue-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 {suffix}
 </button>
 ))}
 </div>
 </div>

 {/* Internal Lot Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Internal Lot Name
 </label>
 <input
 type="text"
 name="internalLotName"
 value={formData.internalLotName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>
 </div>

 {/* Informational Text */}
 <p className="text-sm text-txt-muted italic">
 You will be able to enter specific fill levels on the next page.
 </p>

 {/* Cooperage Size */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Cooperage Size
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="cooperageSize"
 value={formData.cooperageSize}
 onChange={handleInputChange}
 min="0"
 step="0.01"
 className={`flex-1 px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.cooperageSize 
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, cooperageUnit: 'gallons' }))}
 className={`px-4 py-3 transition-colors ${
 formData.cooperageUnit === 'gallons'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Gallons
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, cooperageUnit: 'liters' }))}
 className={`px-4 py-3 transition-colors ${
 formData.cooperageUnit === 'liters'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Liters
 </button>
 </div>
 </div>
 {errors.cooperageSize && (
 <p className="mt-1 text-sm text-red-400">{errors.cooperageSize}</p>
 )}
 </div>

 {/* Type Of Barrels */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Type Of Barrels
 </label>
 <select
 name="typeOfBarrels"
 value={formData.typeOfBarrels}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 >
 {barrelTypes.map((type) => (
 <option key={type} value={type}>
 {type}
 </option>
 ))}
 </select>
 </div>

 {/* Barrel Attributes */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-3">
 Barrel Attributes
 </label>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
 {Object.entries(barrelAttributes).map(([key, value]) => {
 const labels = {
 charred: 'Charred',
 recharred: 'Recharred',
 plain: 'Plain',
 paraffined: 'Paraffined',
 glued: 'Glued',
 reused: 'Reused',
 steamedSoaked: 'Steamed, Soaked'
 }
 return (
 <label key={key} className="flex items-center gap-2 cursor-pointer">
 <input
 type="checkbox"
 name={key}
 checked={value}
 onChange={handleBarrelAttributeChange}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary">{labels[key]}</span>
 </label>
 )
 })}
 </div>
 </div>

 {/* Temperature */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Temperature
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="temperature"
 value={formData.temperature}
 onChange={handleInputChange}
 step="0.1"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, temperatureUnit: 'F' }))}
 className={`px-4 py-3 transition-colors ${
 formData.temperatureUnit === 'F'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 °F
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, temperatureUnit: 'C' }))}
 className={`px-4 py-3 transition-colors ${
 formData.temperatureUnit === 'C'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 °C
 </button>
 </div>
 </div>
 </div>

 {/* Observed PF/ABV */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Observed PF/ABV
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="observedPFABV"
 value={formData.observedPFABV}
 onChange={handleInputChange}
 min={formData.pfABVUnit === 'proof' ? '1' : '0'}
 max={formData.pfABVUnit === 'proof' ? '200' : '100'}
 step="0.1"
 className={`flex-1 px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.observedPFABV 
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => {
 setFormData(prev => ({ ...prev, pfABVUnit: 'proof' }))
 // Clear error when switching units
 if (errors.observedPFABV) {
 setErrors(prev => {
 const newErrors = { ...prev }
 delete newErrors.observedPFABV
 return newErrors
 })
 }
 }}
 className={`px-4 py-3 transition-colors ${
 formData.pfABVUnit === 'proof'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Proof
 </button>
 <button
 type="button"
 onClick={() => {
 setFormData(prev => ({ ...prev, pfABVUnit: 'abv' }))
 // Clear error when switching units
 if (errors.observedPFABV) {
 setErrors(prev => {
 const newErrors = { ...prev }
 delete newErrors.observedPFABV
 return newErrors
 })
 }
 }}
 className={`px-4 py-3 transition-colors ${
 formData.pfABVUnit === 'abv'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 ABV
 </button>
 </div>
 </div>
 {errors.observedPFABV && (
 <p className="mt-1 text-sm text-red-400">{errors.observedPFABV}</p>
 )}
 {formData.pfABVUnit === 'proof' && !errors.observedPFABV && (
 <p className="mt-1 text-xs text-txt-muted">Must be between 1 and 200</p>
 )}
 </div>

 {/* Location */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Location
 </label>
 <input
 type="text"
 name="location"
 value={formData.location}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Assign Rackhouse Slots */}
 <div>
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 name="assignRackhouseSlots"
 checked={formData.assignRackhouseSlots}
 onChange={handleInputChange}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Assign Rackhouse Slots</span>
 </label>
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

 {/* Gauging Method */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Gauging Method?
 </label>
 <div className="flex gap-4">
 <label className="flex items-center gap-2 cursor-pointer">
 <input
 type="radio"
 name="gaugingMethod"
 value="volume"
 checked={formData.gaugingMethod === 'volume'}
 onChange={handleInputChange}
 className="w-5 h-5 text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary">Volume</span>
 </label>
 <label className="flex items-center gap-2 cursor-pointer">
 <input
 type="radio"
 name="gaugingMethod"
 value="weight"
 checked={formData.gaugingMethod === 'weight'}
 onChange={handleInputChange}
 className="w-5 h-5 text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary">Weight</span>
 </label>
 </div>
 </div>

 {/* Owner */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Owner
 </label>
 <select
 name="owner"
 value={formData.owner}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 >
 <option value="">Select owner...</option>
 {owners.map((owner) => (
 <option key={owner} value={owner}>
 {owner}
 </option>
 ))}
 </select>
 </div>

 {/* Consumable Materials Section */}
 <div className="pt-6 section-divider">
 <h2 className="text-heading text-txt-secondary mb-4">Consumable Materials</h2>
 <p className="text-sm text-txt-muted mb-4">
 If 'Units Consumed' is red then you are consuming more units than are in inventory. This will impact cost accounting. You may use the 'Unit Multiplier' to quickly multiply all unit suggestions by a scale factor if required.
 </p>
 <div className="mb-4">
 <button
 type="button"
 onClick={handleEnterReceipt}
 className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-medium flex items-center gap-2"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
 </svg>
 Enter Receipt
 </button>
 </div>
 <div className="mb-6">
 <label className="block text-txt-secondary font-semibold mb-2">
 Unit Multiplier:
 </label>
 <input
 type="number"
 value={unitMultiplier}
 onChange={(e) => setUnitMultiplier(e.target.value)}
 step="0.01"
 min="0"
 className="w-32 px-4 py-2 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
 />
 </div>
 <div className="overflow-x-auto">
 <table className="min-w-full border border-border">
 <thead className="bg-raised">
 <tr>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Material</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Lot # / Exp Date</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Warehouse</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Measurement Unit</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Inventory Units</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Units Consumed</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Cost / Unit</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Total Cost</th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loadingReceipts ? (
 <tr>
 <td colSpan="8" className="px-4 py-4 text-center text-txt-muted">
 Loading receipts...
 </td>
 </tr>
 ) : consumableMaterials.length === 0 ? (
 <tr>
 <td colSpan="8" className="px-4 py-4 text-center text-txt-muted">
 No consumable materials added yet. Click "Enter Receipt" to add materials from receipts.
 </td>
 </tr>
 ) : (
 consumableMaterials.map((material, index) => {
 const isOverInventory = (material.unitsConsumed || 0) > (material.inventoryUnits || 0)
 return (
 <tr key={material.receiptId || material.id || index} className="hover:bg-base/30">
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.material || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.lotNumber || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.warehouse || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.unit || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.inventoryUnits || 0)}</td>
 <td className="px-4 py-3 whitespace-nowrap">
 <input
 type="number"
 value={material.unitsConsumed || 0}
 onChange={(e) => handleUnitsConsumedChange(index, e.target.value)}
 step="0.01"
 min="0"
 className={`w-24 px-2 py-1 border rounded text-sm ${
 isOverInventory 
 ? 'border-red-500 bg-red-500/10 text-red-400' 
 : 'border-border bg-raised text-txt-primary'
 } focus:outline-none focus:ring-2 focus:ring-accent-gold/20`}
 />
 </td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.costPerUnit || 0)}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.totalCost || 0)}</td>
 </tr>
 )
 })
 )}
 {/* Input row for adding new material */}
 <tr className="bg-raised">
 <td colSpan="8" className="px-4 py-3">
 <div className="flex gap-4 items-center">
 <div className="relative flex-1 max-w-md">
 <select
 value={selectedRawMaterial}
 onChange={(e) => setSelectedRawMaterial(e.target.value)}
 disabled={loadingRawMaterials}
 className="w-full px-4 py-2.5 border border-border rounded-button text-txt-primary bg-raised disabled:bg-base/20 disabled:cursor-not-allowed appearance-none"
 style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3E%3Cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem' }}
 >
 <option value="">
 {loadingRawMaterials ? 'Loading raw materials...' : availableRawMaterials.length === 0 ? 'No materials available' : 'Select...'}
 </option>
 {availableRawMaterials.length > 0 && availableRawMaterials.map((material) => (
 <option key={material.id} value={material.id}>
 {material.name || 'Unnamed Material'}
 </option>
 ))}
 </select>
 </div>
 <button
 type="button"
 onClick={handleAddRawMaterial}
 disabled={!selectedRawMaterial || loadingRawMaterials}
 className={`px-4 py-2.5 rounded-button transition-colors font-medium ${
  !selectedRawMaterial || loadingRawMaterials
   ? 'bg-base/30 text-txt-muted cursor-not-allowed'
   : 'bg-accent-gold text-txt-inverse hover:bg-amber-800'
 }`}
 >
 Add Selected As Additional Material
 </button>
 </div>
 </td>
 </tr>
 </tbody>
 </table>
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
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Next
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

export default NewFill
