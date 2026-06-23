import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewFermentationStep2() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 // Get data from previous step
 const step1Data = location.state?.step1Data
 const step1FormData = step1Data?.formData || {}

 // Early return if no step1Data
 if (!step1Data) {
  return (
   <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div className="form-container p-8 text-center">
     <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
     <p className="text-txt-muted mb-6">Please complete Step 1 first before proceeding to Step 2.</p>
     <button
      onClick={() => navigate('/production/new-fermentation')}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
     >
      Go to Step 1
     </button>
    </div>
   </div>
  )
 }

 const [availableRawMaterials, setAvailableRawMaterials] = useState([])
 const [consumableMaterials, setConsumableMaterials] = useState([])
 const [selectedRawMaterial, setSelectedRawMaterial] = useState('')
 const [loadingRawMaterials, setLoadingRawMaterials] = useState(false)
 const [unitMultiplier, setUnitMultiplier] = useState('1.00')
 const [errors, setErrors] = useState({})

 // Load raw materials from database
 useEffect(() => {
  if (userId) {
   loadRawMaterials()
  }
 }, [userId])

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
   console.error('[loadRawMaterials] Error details:', {
    message: err.message,
    name: err.name,
    stack: err.stack
   })
   setAvailableRawMaterials([])
   setLoadingRawMaterials(false)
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
  
  // Check if material is already added
  if (consumableMaterials.some(rm => rm.id === material.id)) {
   alert('This raw material is already in the list')
   return
  }
  
  // Add raw material to the list
  const newMaterial = {
   id: material.id,
   material: material.name || 'Unnamed Material',
   lotNumber: '',
   expDate: '',
   warehouse: 'Default Warehouse',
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
  const updated = [...consumableMaterials]
  const unitsConsumed = parseFloat(value) || 0
  updated[index].unitsConsumed = unitsConsumed
  updated[index].totalCost = unitsConsumed * (updated[index].costPerUnit || 0)
  setConsumableMaterials(updated)
 }

 const handleUnitMultiplierChange = (value) => {
  setUnitMultiplier(value)
  // Apply multiplier to all units consumed
  const multiplier = parseFloat(value) || 1.0
  const updated = consumableMaterials.map(material => ({
   ...material,
   unitsConsumed: (material.inventoryUnits || 0) * multiplier,
   totalCost: (material.inventoryUnits || 0) * multiplier * (material.costPerUnit || 0)
  }))
  setConsumableMaterials(updated)
 }

 const parseTimestamp = (value) => {
  if (!value) return new Date().toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
 }

 const handleSubmit = async (e) => {
  e.preventDefault()

  if (!userId) {
   alert('You must be signed in to submit a fermentation cook.')
   return
  }

  try {
   const cookId = step1Data.cookId || crypto.randomUUID()
   const enabledAllocations = (step1Data?.fermenterAllocations || []).filter(f => f.enabled !== false)
   const fermenterNames = enabledAllocations.map(f => f.fermenter).filter(Boolean)
   const totalVolume = enabledAllocations.reduce((sum, f) => sum + (parseFloat(f.volume) || 0), 0)

   // Merge with existing draft from step 1 so we don't drop fields
   let existingCook = null
   try {
    existingCook = await dynamoDBService.getItem('fermentation_cooks', { id: cookId }, userId)
   } catch {
    // Draft may not exist if step 1 save failed; continue with new record
   }

   const now = new Date().toISOString()
   const cookData = {
    ...(existingCook || {}),
    id: cookId,
    timestamp: parseTimestamp(step1FormData.timestamp),
    mashBillId: step1FormData.mashBill || '',
    mashBillName: step1Data?.selectedMashBill?.mashBillName || '',
    totalBatchSize: parseFloat(step1FormData.totalBatchSize || 0),
    batchSizeUnit: step1FormData.batchSizeUnit || 'Gallons',
    startingSG: parseFloat(step1FormData.startingSG || 0),
    startingBrix: parseFloat(step1FormData.startingBrix || 0),
    lotName: step1FormData.lotName || '',
    cookNumber: step1FormData.cookNumber || '',
    laborHours: parseFloat(step1FormData.laborHours || 0),
    fermenterAllocations: enabledAllocations,
    fermenter: fermenterNames.join(', '),
    totalVolume,
    rawMaterials: consumableMaterials,
    unitMultiplier: parseFloat(unitMultiplier || 1.0),
    // Advanced/Starting Observations
    operatorName: step1FormData.operatorName || '',
    sourMashSweetMash: step1FormData.sourMashSweetMash || '',
    baseWaterVolume: parseFloat(step1FormData.baseWaterVolume || 0),
    baseWaterPH: step1FormData.baseWaterPH || '',
    backsetVolume: parseFloat(step1FormData.backsetVolume || 0),
    backsetPH: step1FormData.backsetPH || '',
    premashPH: step1FormData.premashPH || '',
    yeastPitchTemp: step1FormData.yeastPitchTemp || '',
    coolingNoteProfile: step1FormData.coolingNoteProfile || '',
    startingTemp: step1FormData.startingTemp || '',
    startingPH: step1FormData.startingPH || '',
    startingNotes: step1FormData.startingNotes || '',
    additionalMetric1: step1FormData.additionalMetric1 || '',
    additionalMetric2: step1FormData.additionalMetric2 || '',
    status: 'active',
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: existingCook?.createdAt || now,
    updatedAt: now,
   }
   
   console.log('Saving fermentation cook:', cookData)
   
   await dynamoDBService.putItem('fermentation_cooks', cookData, userId)
   
   alert('Fermentation cook submitted successfully!')
   navigate('/production/fermentation-log', { state: { refresh: true } })
  } catch (err) {
   console.error('Error submitting fermentation cook:', err)
   alert(`Failed to submit fermentation cook: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/production/fermentation-log')
 }

 const formatNumber = (num, decimals = 2) => {
  if (num === '' || num === null || num === undefined) return ''
  return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 const formatCurrency = (num) => {
  if (num === '' || num === null || num === undefined) return '$0.00'
  return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '$0.00'
 }

 const getUserDisplay = (logUser) => {
  if (!logUser) return '—'
  
  // If it's an email format, return as is
  if (typeof logUser === 'string' && logUser.includes('@')) {
   return logUser
  }
  
  // If it matches the current user's ID, show their email
  if (authUser && (logUser === authUser.id || logUser === authUser.sub)) {
   return authUser.email || authUser.name || 'Current User'
  }
  
  // Otherwise, hide UUIDs and show a generic value
  if (typeof logUser === 'string' && logUser.length > 20) {
   return '—'
  }
  
  return logUser
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Create Cook: Step 2 of 2
    </h1>
    <a href="#" className="text-accent-gold hover:text-accent-gold text-sm">
     Enter Receipt
    </a>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    {/* Consumed Raw Material Lots Section */}
    <div>
     <h2 className="text-heading text-txt-secondary mb-4">Consumed Raw Material Lots</h2>
     <p className="text-sm text-txt-muted mb-4">
      If 'Units Consumed' is red then you are consuming more units than are in inventory. This will impact cost accounting. You may use the 'Unit Multiplier' to quickly multiply all unit suggestions by a scale factor if required.
     </p>
     
     <div className="mb-6">
      <label className="block text-txt-secondary font-semibold mb-2">
       Unit Multiplier:
      </label>
      <input
       type="number"
       value={unitMultiplier}
       onChange={(e) => handleUnitMultiplierChange(e.target.value)}
       step="0.01"
       min="0"
       className="w-32 px-4 py-2 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
     </div>

     {/* Raw Materials Table */}
     <div className="mb-4">
      <div className="overflow-x-auto">
       <table className="min-w-full divide-y divide-border-subtle">
        <thead className="bg-raised">
         <tr>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Material</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Lot # / Exp Date</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Warehouse</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Measurement Unit</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Inventory Units</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Units Consumed</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Cost / Unit</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Total Cost</th>
         </tr>
        </thead>
        <tbody className="bg-raised divide-y divide-gray-200">
         {consumableMaterials.length === 0 ? (
          <tr>
           <td colSpan="8" className="px-4 py-8 text-center text-txt-muted">No raw materials added yet</td>
          </tr>
         ) : (
          consumableMaterials.map((material, index) => (
           <tr key={index} className="hover:bg-base/30">
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.material || '-'}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.lotNumber || material.expDate ? `${material.lotNumber || ''} / ${material.expDate || ''}` : '-'}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.warehouse || '-'}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.unit || '-'}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.inventoryUnits || 0)}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm">
             <input
              type="number"
              value={material.unitsConsumed}
              onChange={(e) => handleUnitsConsumedChange(index, e.target.value)}
              step="0.01"
              min="0"
              className={`w-24 px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 ${
               (material.unitsConsumed || 0) > (material.inventoryUnits || 0) ? 'text-red-400' : ''
              }`}
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatCurrency(material.costPerUnit || 0)}</td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatCurrency(material.totalCost || 0)}</td>
           </tr>
          ))
         )}
        </tbody>
       </table>
      </div>
     </div>
    </div>

    {/* Add Raw Material */}
    <div className="flex gap-4 items-center">
     <div className="relative flex-1 max-w-md">
      <select
       value={selectedRawMaterial}
       onChange={(e) => {
        console.log('[select] Changed to:', e.target.value)
        setSelectedRawMaterial(e.target.value)
       }}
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

    {/* Action Buttons */}
    <div className="flex justify-start gap-4 pt-6 section-divider">
     <button
      type="button"
      onClick={handleCancel}
      className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold"
     >
      Cancel
     </button>
     <button
      type="button"
      onClick={handleSubmit}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
     >
      Submit
     </button>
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

export default NewFermentationStep2

