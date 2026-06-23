import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewBottlingRunStep2() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()

 // Get data from Step 1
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
      onClick={() => navigate('/processing/new-bottling-run')}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
     >
      Go to Step 1
     </button>
    </div>
   </div>
  )
 }

 // State for raw materials
 const [availableRawMaterials, setAvailableRawMaterials] = useState([])
 const [loadingRawMaterials, setLoadingRawMaterials] = useState(false)
 const [selectedRawMaterial, setSelectedRawMaterial] = useState('')
 const [consumableMaterials, setConsumableMaterials] = useState([])
 const [loadingReceipts, setLoadingReceipts] = useState(false)

 // Load raw materials from DynamoDB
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
   const items = await dynamoDBService.scanTable('raw_materials', userId).catch(() => [])
   // Sort by name
   items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
   setAvailableRawMaterials(items)
  } catch (err) {
   console.error('Error loading raw materials:', err)
   setAvailableRawMaterials([])
  } finally {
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

 const handleNext = (e) => {
  e.preventDefault()

  // Navigate to Step 3 with form data
  navigate('/processing/new-bottling-run/step-3', {
   state: {
    step1Data: step1Data,
    step2Data: {
     consumableMaterials
    }
   }
  })
 }

 const handleCancel = () => {
  navigate('/processing/bottling-run-log')
 }

 // Get product name from step 1 (internal spirit type)
 const productName = step1FormData.internalSpiritType || ''

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Bottling Run: Step 2 of 4
    </h1>
    <h2 className="text-xl font-semibold text-txt-primary mb-2">
     Consumed Raw Material Lots
    </h2>
    {productName && (
     <p className="text-lg text-txt-secondary">{productName}</p>
    )}
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    {/* Informational Text */}
    <p className="text-sm text-txt-muted">
     If 'Units Consumed' is red then you are consuming more units than are in inventory. This will impact cost accounting.
    </p>

    {/* Raw Materials Table */}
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
       {consumableMaterials.length === 0 ? (
        <tr>
         <td colSpan="8" className="px-4 py-4 text-center text-txt-muted">
          No raw materials added yet. Select a material below to add.
         </td>
        </tr>
       ) : (
        consumableMaterials.map((material, index) => {
         const isOverInventory = (material.unitsConsumed || 0) > (material.inventoryUnits || 0)
         return (
          <tr key={material.id || index} className="hover:bg-base/30">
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
      onClick={handleNext}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
     >
      Next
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

export default NewBottlingRunStep2

