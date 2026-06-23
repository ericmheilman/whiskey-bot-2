import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewFermentation() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [mashBills, setMashBills] = useState([])
 const [loadingMashBills, setLoadingMashBills] = useState(true)
 const [fermenters, setFermenters] = useState([])
 const [loadingFermenters, setLoadingFermenters] = useState(true)

 const [formData, setFormData] = useState({
 timestamp: new Date().toLocaleString('en-US', { 
 month: 'numeric', 
 day: 'numeric', 
 year: 'numeric', 
 hour: 'numeric', 
 minute: '2-digit',
 hour12: true 
 }),
 mashBill: '',
 totalBatchSize: '0.00',
 batchSizeUnit: 'Gallons',
 startingSG: '0.00',
 startingBrix: '0.00',
 lotName: '',
 cookNumber: '584',
 laborHours: '',
 // Advanced/Starting Observations
 operatorName: '',
 sourMashSweetMash: '',
 baseWaterVolume: '0.00',
 baseWaterPH: '',
 backsetVolume: '0.00',
 backsetPH: '',
 premashPH: '',
 yeastPitchTemp: '',
 coolingNoteProfile: '',
 startingTemp: '',
 startingPH: '',
 startingNotes: '',
 additionalMetric1: '',
 additionalMetric2: ''
 })

 const [fermenterAllocations, setFermenterAllocations] = useState([
 { fermenter: 'F1', volume: '0.00', enabled: true }
 ])

 const [selectedMashBill, setSelectedMashBill] = useState(null)
 const [showAdvancedObservations, setShowAdvancedObservations] = useState(false)

 // Load mash bills and fermenters from DynamoDB
 useEffect(() => {
 if (userId) {
 loadMashBills()
 loadFermenters()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadMashBills()
 loadFermenters()
 } else {
 setLoadingMashBills(false)
 setLoadingFermenters(false)
 console.warn('No userId available, cannot load data')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadMashBills = async () => {
 if (!userId) {
 console.warn('Cannot load mash bills: userId is missing')
 setLoadingMashBills(false)
 return
 }
 try {
 setLoadingMashBills(true)
 console.log('Loading mash bills for userId:', userId)
 const items = await dynamoDBService.scanTable('mash_bills', userId)
 console.log('Loaded mash bills:', items.length, 'items')
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.mashBillName || '').localeCompare(b.mashBillName || '')
 })
 setMashBills(items)
 } catch (err) {
 console.error('Error loading mash bills:', err)
 console.error('Error details:', {
 message: err.message,
 name: err.name
 })
 // Set empty array on error so UI shows the error message
 setMashBills([])
 } finally {
 setLoadingMashBills(false)
 }
 }

 const loadFermenters = async () => {
 if (!userId) {
 console.warn('Cannot load fermenters: userId is missing')
 setLoadingFermenters(false)
 return
 }
 try {
 setLoadingFermenters(true)
 console.log('Loading fermenters for userId:', userId)
 const items = await dynamoDBService.scanTable('fermenters', userId)
 console.log('Loaded fermenters:', items.length, 'items')
 // Extract fermenter names/IDs and sort them
 const fermenterNames = items
 .map(f => f.name || f.id || f.fermenterName || f.fermenter)
 .filter(Boolean)
 .sort()
 setFermenters(fermenterNames.length > 0 ? fermenterNames : ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'])
 } catch (err) {
 console.error('Error loading fermenters:', err)
 // Fallback to default fermenters if table doesn't exist yet
 setFermenters(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'])
 } finally {
 setLoadingFermenters(false)
 }
 }

 useEffect(() => {
 if (formData.mashBill) {
 const mashBill = mashBills.find(mb => mb.id === formData.mashBill)
 setSelectedMashBill(mashBill)
 
 // Prepopulate total batch size and unit from selected mash bill
 if (mashBill) {
 const batchSize = mashBill.batchSize || mashBill.totalBatchSize || '0.00'
 const unit = mashBill.unit || mashBill.batchSizeUnit || 'gallons'
 
 // Convert unit to match form format (Gallons/Liters)
 const formattedUnit = unit.toLowerCase() === 'gallons' ? 'Gallons' : 
 unit.toLowerCase() === 'liters' ? 'Liters' : 
 unit.charAt(0).toUpperCase() + unit.slice(1).toLowerCase()
 
 setFormData(prev => ({
 ...prev,
 totalBatchSize: batchSize.toString(),
 batchSizeUnit: formattedUnit
 }))
 }
 } else {
 setSelectedMashBill(null)
 }
 }, [formData.mashBill, mashBills])

 const handleInputChange = (e) => {
 const { name, value } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: value
 }))
 }

 const handleUnitToggle = () => {
 setFormData(prev => ({
 ...prev,
 batchSizeUnit: prev.batchSizeUnit === 'Gallons' ? 'Liters' : 'Gallons'
 }))
 }

 const handleFermenterChange = (index, field, value) => {
 const updated = [...fermenterAllocations]
 if (field === 'enabled') {
 updated[index].enabled = value
 } else {
 updated[index][field] = value
 }
 setFermenterAllocations(updated)
 }

 const handleAddFermenter = () => {
 const availableFermenters = fermenters.filter(f => 
 !fermenterAllocations.some(fa => fa.fermenter === f && fa.enabled)
 )
 if (availableFermenters.length > 0) {
 setFermenterAllocations([
 ...fermenterAllocations,
 { fermenter: availableFermenters[0], volume: '0.00', enabled: true }
 ])
 }
 }

 const handleRemoveFermenter = (index) => {
 if (fermenterAllocations.length > 1) {
 setFermenterAllocations(fermenterAllocations.filter((_, i) => i !== index))
 }
 }

 const handleNext = async (e) => {
 e.preventDefault()
 try {
 // Calculate total volume from fermenter allocations
 const totalVolume = fermenterAllocations
 .filter(f => f.enabled)
 .reduce((sum, f) => sum + (parseFloat(f.volume) || 0), 0)

 const cookId = crypto.randomUUID()

 const cookData = {
 id: cookId,
 timestamp: new Date().toISOString(),
 mashBillId: formData.mashBill,
 mashBillName: selectedMashBill?.mashBillName || '',
 totalBatchSize: parseFloat(formData.totalBatchSize) || 0,
 batchSizeUnit: formData.batchSizeUnit,
 startingSG: parseFloat(formData.startingSG) || 0,
 startingBrix: parseFloat(formData.startingBrix) || 0,
 lotName: formData.lotName || '',
 cookNumber: formData.cookNumber || '',
 laborHours: parseFloat(formData.laborHours) || 0,
 fermenterAllocations: fermenterAllocations.filter(f => f.enabled),
 totalVolume: totalVolume,
 // Advanced/Starting Observations
 operatorName: formData.operatorName || '',
 sourMashSweetMash: formData.sourMashSweetMash || '',
 baseWaterVolume: parseFloat(formData.baseWaterVolume) || 0,
 baseWaterPH: formData.baseWaterPH || '',
 backsetVolume: parseFloat(formData.backsetVolume) || 0,
 backsetPH: formData.backsetPH || '',
 premashPH: formData.premashPH || '',
 yeastPitchTemp: formData.yeastPitchTemp || '',
 coolingNoteProfile: formData.coolingNoteProfile || '',
 startingTemp: formData.startingTemp || '',
 startingPH: formData.startingPH || '',
 startingNotes: formData.startingNotes || '',
 additionalMetric1: formData.additionalMetric1 || '',
 additionalMetric2: formData.additionalMetric2 || '',
 status: 'draft', // Step 1 of 2, will be completed in step 2
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString(),
 }

 if (!userId) {
 alert('You must be signed in to save fermentation cooks.')
 return
 }
 await dynamoDBService.putItem('fermentation_cooks', cookData, userId)

    // Navigate to step 2, passing the cookId so step 2 updates the same record
    navigate('/production/new-fermentation/step-2', {
      state: {
        step1Data: {
          cookId,
          formData,
          fermenterAllocations,
          selectedMashBill
        }
      }
    })
 } catch (error) {
 console.error('Error saving fermentation cook:', error)
 alert(`Failed to save fermentation cook: ${error.message}`)
 }
 }

 const handleCancel = () => {
 navigate('/production/fermentation-log')
 }

 const handleAdvancedObservations = () => {
 setShowAdvancedObservations(!showAdvancedObservations)
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Create Cook: Step 1 of 2
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form onSubmit={handleNext} className="space-y-6">
 {/* Two Column Layout */}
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
 <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 </div>
 </div>

 {/* Mash Bill */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Mash Bill
 </label>
 <select
 name="mashBill"
 value={formData.mashBill}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 >
 <option value="">Choose mash bill...</option>
 {loadingMashBills ? (
 <option disabled>Loading mash bills...</option>
 ) : mashBills.length === 0 ? (
 <option disabled>No mash bills found. Create some in Settings → Mash Bills.</option>
 ) : (
 mashBills.map(mb => (
 <option key={mb.id} value={mb.id}>
 {mb.mashBillName || 'Unnamed Mash Bill'}
 </option>
 ))
 )}
 </select>
 {selectedMashBill && (
 <p className="mt-2 text-sm text-txt-muted leading-relaxed">
 The above Gallon value is the standard mash size entered and managed in Setup - Mash Bill Setup. You can enter any gallon quantity into your fermenter below and the system will scale the estimated raw material usage on the next screen according to the Mash Bill Ingredients.
 </p>
 )}
 </div>

 {/* Total Batch Size */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Total Batch Size
 </label>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          inputMode="decimal"
          name="totalBatchSize"
          value={formData.totalBatchSize}
          onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
          onChange={handleInputChange}
          className="min-w-0 flex-1 h-11 px-4 py-0 input-dark"
        />
        <select
          name="batchSizeUnit"
          value={formData.batchSizeUnit}
          onChange={handleInputChange}
          className="w-28 shrink-0 h-11 px-4 py-0 input-dark whitespace-nowrap"
        >
          <option value="Gallons">Gallons</option>
          <option value="Liters">Liters</option>
        </select>
        <button
          type="button"
          onClick={handleUnitToggle}
          title={`Switch to ${formData.batchSizeUnit === 'Gallons' ? 'Liters' : 'Gallons'}`}
          className={`shrink-0 h-11 w-11 rounded-input border transition-colors duration-150 flex items-center justify-center ${
            formData.batchSizeUnit === 'Gallons'
              ? 'bg-accent-gold border-accent-gold text-txt-primary'
              : 'bg-raised border-border text-txt-secondary'
          }`}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
 </div>
 </div>

 {/* Starting SG/Brix */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting SG/Brix
 </label>
 <div className="grid grid-cols-2 gap-2">
 <div>
 <input
 type="number"
 name="startingSG"
 value={formData.startingSG}
 onChange={handleInputChange}
 step="0.0001"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 <label className="block text-xs text-txt-muted mt-1">SG</label>
 </div>
 <div>
 <input
 type="number"
 name="startingBrix"
 value={formData.startingBrix}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 <label className="block text-xs text-txt-muted mt-1">Brix</label>
 </div>
 </div>
 </div>
 </div>

 {/* Right Column */}
 <div className="space-y-6">
 {/* Lot Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Lot Name
 </label>
 <input
 type="text"
 name="lotName"
 value={formData.lotName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Cook Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Cook Number
 </label>
 <input
 type="text"
 name="cookNumber"
 value={formData.cookNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Labor Hours */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Labor Hours
 </label>
 <input
 type="number"
 name="laborHours"
 value={formData.laborHours}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 input-dark"
 />
 </div>
 </div>
 </div>

 {/* Fermenter(s) To Fill */}
 <div className="pt-6 section-divider">
 <div className="flex items-center justify-between mb-4">
 <label className="block text-txt-secondary font-semibold">
 Fermenter(s) To Fill
 </label>
 <button
 type="button"
 onClick={handleAddFermenter}
 className="px-3 py-1 text-sm bg-base/20 text-txt-secondary rounded hover:bg-raised transition-colors"
 >
 + Add Fermenter
 </button>
 </div>
 <div className="space-y-3">
 {fermenterAllocations.map((allocation, index) => (
 <div key={index} className="flex gap-3 items-end">
 <div className="flex-1">
 <label className="block text-xs text-txt-muted mb-1">Fermenter</label>
 <select
 value={allocation.fermenter}
 onChange={(e) => handleFermenterChange(index, 'fermenter', e.target.value)}
 className="w-full h-11 px-4 py-0 input-dark"
 >
 <option value="">Select fermenter...</option>
 {loadingFermenters ? (
 <option disabled>Loading fermenters...</option>
 ) : (
 fermenters.map(f => (
 <option key={f} value={f}>
 {f}
 </option>
 ))
 )}
 </select>
 </div>
 <div className="flex-1">
 <label className="block text-xs text-txt-muted mb-1">Volume</label>
 <input
 type="number"
 value={allocation.volume}
 onChange={(e) => handleFermenterChange(index, 'volume', e.target.value)}
 step="0.01"
 min="0"
 className="w-full h-11 px-4 py-0 input-dark"
 />
 </div>
 <div className="flex-shrink-0">
 <label className="block text-xs text-txt-muted mb-1 opacity-0">Enabled</label>
 <button
 type="button"
 onClick={() => handleFermenterChange(index, 'enabled', !allocation.enabled)}
 title={allocation.enabled ? 'Disable fermenter' : 'Enable fermenter'}
 className={`h-11 w-11 rounded-input border transition-colors duration-150 flex items-center justify-center ${
 allocation.enabled
 ? 'bg-accent-gold border-accent-gold'
 : 'bg-raised border-border'
 }`}
 >
 <svg className="w-4 h-4 text-txt-primary" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 </div>
 {fermenterAllocations.length > 1 && (
 <div className="flex-shrink-0">
 <label className="block text-xs text-txt-muted mb-1 opacity-0">Remove</label>
 <button
 type="button"
 onClick={() => handleRemoveFermenter(index)}
 className="px-3 py-2 text-red-400 hover:bg-red-500/5 rounded transition-colors"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>
 )}
 </div>
 ))}
 </div>
 </div>

 {/* Advanced/Starting Observations Button */}
 <div className="pt-4">
 <button
 type="button"
 onClick={handleAdvancedObservations}
 className={`w-full px-6 py-3 rounded-button transition-colors duration-150 font-semibold ${
 showAdvancedObservations
 ? 'bg-red-500/10 hover:bg-red-500/15 text-txt-primary'
 : 'btn-primary text-txt-primary'
 }`}
 >
 Advanced/Starting Observations...
 </button>
 </div>

 {/* Advanced/Starting Observations Section */}
 {showAdvancedObservations && (
 <div className="pt-4 section-divider space-y-4">
 <h3 className="text-sm font-semibold text-txt-secondary mb-4">Advanced/Starting Observations</h3>
 
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {/* Operator Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Operator Name
 </label>
 <input
 type="text"
 name="operatorName"
 value={formData.operatorName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Sour Mash / Sweet Mash */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Sour Mash / Sweet Mash
 </label>
 <div className="flex gap-2">
 <input
 type="text"
 name="sourMashSweetMash"
 value={formData.sourMashSweetMash}
 onChange={handleInputChange}
 className="flex-1 px-4 py-3 input-dark"
 />
 <button
 type="button"
 className="px-4 py-3 bg-accent-gold border border-accent-gold rounded-button text-txt-primary"
 >
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 <span className="px-3 py-3 text-sm text-txt-muted flex items-center">Users</span>
 </div>
 </div>

 {/* Base Water Volume */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Base Water Volume
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="baseWaterVolume"
 value={formData.baseWaterVolume}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 input-dark"
 />
 <button
 type="button"
 className="px-4 py-3 bg-accent-gold border border-accent-gold rounded-button text-txt-primary"
 >
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 <span className="px-3 py-3 text-sm text-txt-muted flex items-center">Gallons</span>
 </div>
 </div>

 {/* Base Water pH */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Base Water pH
 </label>
 <input
 type="text"
 name="baseWaterPH"
 value={formData.baseWaterPH}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Backset Volume */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Backset Volume
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="backsetVolume"
 value={formData.backsetVolume}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 input-dark"
 />
 <button
 type="button"
 className="px-4 py-3 bg-accent-gold border border-accent-gold rounded-button text-txt-primary"
 >
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 <span className="px-3 py-3 text-sm text-txt-muted flex items-center">Gallons</span>
 </div>
 </div>

 {/* Backset pH */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Backset pH
 </label>
 <input
 type="text"
 name="backsetPH"
 value={formData.backsetPH}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Premash pH */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Premash pH
 </label>
 <input
 type="text"
 name="premashPH"
 value={formData.premashPH}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Yeast Pitch Temp */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Yeast Pitch Temp
 </label>
 <div className="flex gap-2">
 <input
 type="text"
 name="yeastPitchTemp"
 value={formData.yeastPitchTemp}
 onChange={handleInputChange}
 className="flex-1 px-4 py-3 input-dark"
 />
 <button
 type="button"
 className="px-4 py-3 bg-accent-gold border border-accent-gold rounded-button text-txt-primary"
 >
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 <span className="px-3 py-3 text-sm text-txt-muted flex items-center">°C</span>
 </div>
 </div>

 {/* Cooling Note/Profile */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Cooling Note/Profile
 </label>
 <input
 type="text"
 name="coolingNoteProfile"
 value={formData.coolingNoteProfile}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Starting Temp */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting Temp
 </label>
 <div className="flex gap-2">
 <input
 type="text"
 name="startingTemp"
 value={formData.startingTemp}
 onChange={handleInputChange}
 className="flex-1 px-4 py-3 input-dark"
 />
 <button
 type="button"
 className="px-4 py-3 bg-accent-gold border border-accent-gold rounded-button text-txt-primary"
 >
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
 </svg>
 </button>
 <span className="px-3 py-3 text-sm text-txt-muted flex items-center">°C</span>
 </div>
 </div>

 {/* Starting pH */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting pH
 </label>
 <input
 type="text"
 name="startingPH"
 value={formData.startingPH}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Starting Notes */}
 <div className="md:col-span-2">
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting Notes
 </label>
 <textarea
 name="startingNotes"
 value={formData.startingNotes}
 onChange={handleInputChange}
 rows={3}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Additional Metric 1 */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Additional Metric 1
 </label>
 <input
 type="text"
 name="additionalMetric1"
 value={formData.additionalMetric1}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Additional Metric 2 */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Additional Metric 2
 </label>
 <input
 type="text"
 name="additionalMetric2"
 value={formData.additionalMetric2}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>
 </div>
 </div>
 )}

 {/* Navigation Buttons */}
 <div className="flex justify-start gap-4 pt-6 section-divider">
 <button
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button transition-colors duration-150 font-semibold "
 >
 Next
 </button>
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-transparent border border-border text-txt-secondary rounded-button transition-colors duration-150 font-semibold "
 >
 Cancel
 </button>
 </div>
 </form>
 </div>

 {/* Help Button - Bottom Right */}
 <div className="fixed bottom-6 right-6">
 <button className="w-14 h-14 bg-accent-gold text-txt-inverse rounded-full transition-colors duration-150 flex items-center justify-center">
 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </button>
 </div>
 </div>
 )
}

export default NewFermentation
