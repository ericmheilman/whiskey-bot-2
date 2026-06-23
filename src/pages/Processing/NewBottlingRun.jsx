import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewBottlingRun() {
 const navigate = useNavigate()
 const userId = useUserId()

 // State for dropdowns
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)

 // State for tanks
 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [tankSearchQuery, setTankSearchQuery] = useState('')

 // Form state
 const [formData, setFormData] = useState({
  internalSpiritType: '',
  lotName: '',
  bottlingNumber: '401',
  timestamp: new Date().toLocaleString('en-US', { 
   month: 'numeric', 
   day: 'numeric', 
   year: 'numeric', 
   hour: 'numeric', 
   minute: '2-digit',
   hour12: true 
  }),
  bottlingLine: '',
  notes: ''
 })

 const [errors, setErrors] = useState({})

 // Load internal spirit types and tanks from DynamoDB
 useEffect(() => {
  if (userId) {
   loadInternalSpiritTypes()
   loadTanks()
  } else {
   // Wait a bit if userId is not available yet
   const timer = setTimeout(() => {
    if (userId) {
     loadInternalSpiritTypes()
     loadTanks()
    } else {
     setLoadingSpiritTypes(false)
     setLoadingTanks(false)
     console.warn('No userId available, cannot load data')
    }
   }, 500)
   return () => clearTimeout(timer)
  }
 }, [userId])

 const loadInternalSpiritTypes = async () => {
  if (!userId) {
   console.warn('[loadInternalSpiritTypes] Cannot load: userId is missing')
   setLoadingSpiritTypes(false)
   setInternalSpiritTypes([])
   return
  }
  try {
   setLoadingSpiritTypes(true)
   const items = await dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => [])
   // Sort by sortOrder, then by name
   items.sort((a, b) => {
    const orderA = a.sortOrder || 999
    const orderB = b.sortOrder || 999
    if (orderA !== orderB) return orderA - orderB
    return (a.internalSpiritType || '').localeCompare(b.internalSpiritType || '')
   })
   setInternalSpiritTypes(items)
  } catch (err) {
   console.error('Error loading internal spirit types:', err)
   setInternalSpiritTypes([])
  } finally {
   setLoadingSpiritTypes(false)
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
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   // Filter for processing bulk tanks (account contains "Processing" or "Bulk")
   // Sort by name
   const processingTanks = items
    .filter(tank => {
     const account = (tank.account || '').toLowerCase()
     return account.includes('processing') || account.includes('bulk')
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
   setTanks(processingTanks)
  } catch (err) {
   console.error('Error loading tanks:', err)
   setTanks([])
  } finally {
   setLoadingTanks(false)
  }
 }

 const handleInputChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: value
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

 const validateForm = () => {
  const newErrors = {}
  
  if (!formData.internalSpiritType) {
   newErrors.internalSpiritType = 'Internal Spirit Type is required'
  }
  
  if (!formData.bottlingNumber || formData.bottlingNumber.trim() === '') {
   newErrors.bottlingNumber = 'Bottling Number is required'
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
  navigate('/processing/new-bottling-run/step-2', {
   state: {
    step1Data: {
     formData
    }
   }
  })
 }

 const handleCancel = () => {
  navigate('/processing/bottling-run-log')
 }

 // Filter tanks based on search query
 const filteredTanks = tanks.filter(tank => {
  if (!tankSearchQuery.trim()) return true
  const query = tankSearchQuery.toLowerCase()
  const name = (tank.name || '').toLowerCase()
  const spirit = (tank.internalSpiritType || tank.spirit || '').toLowerCase()
  return name.includes(query) || spirit.includes(query)
 })

 // Format date for display
 const formatDate = (dateString) => {
  if (!dateString) return '—'
  try {
   const date = new Date(dateString)
   return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
  } catch {
   return dateString
  }
 }

 // Format number with 2 decimal places
 const formatNumber = (num) => {
  if (num === null || num === undefined || num === '') return '—'
  const value = typeof num === 'number' ? num : parseFloat(num)
  if (isNaN(value)) return '—'
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Bottling Run: Step 1 of 4
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-8">
    {/* Section 1: Bottling Run Configuration */}
    <div className="space-y-4">
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Internal Spirit Type to Bottle
      </label>
      <select
       name="internalSpiritType"
       value={formData.internalSpiritType}
       onChange={handleInputChange}
       className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
        errors.internalSpiritType
         ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
         : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
       }`}
      >
       <option value="">Choose Spirit or Tank</option>
       {loadingSpiritTypes ? (
        <option value="" disabled>Loading spirit types...</option>
       ) : (
        internalSpiritTypes.map((spiritType) => (
         <option key={spiritType.id || spiritType.internalSpiritType} value={spiritType.internalSpiritType || spiritType.id}>
          {spiritType.internalSpiritType || spiritType.id}
         </option>
        ))
       )}
      </select>
      {errors.internalSpiritType && (
       <p className="mt-1 text-sm text-red-500">{errors.internalSpiritType}</p>
      )}
     </div>

     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Recasing Product
      </label>
      <a 
       href="#" 
       className="text-blue-500 hover:text-blue-400 underline"
       onClick={(e) => {
        e.preventDefault()
        // TODO: Navigate to recasing product page
        console.log('Navigate to recasing product')
       }}
      >
       Re-casing products in now a standalone transaction type!
      </a>
     </div>
    </div>

    {/* Section 2: Current Processing Bulk Tanks */}
    <div className="space-y-4">
     <h2 className="text-xl font-semibold text-txt-primary">Current Processing Bulk Tanks</h2>
     
     <div>
      <input
       type="text"
       placeholder="Search"
       value={tankSearchQuery}
       onChange={(e) => setTankSearchQuery(e.target.value)}
       className="w-full px-4 py-2 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
     </div>

     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {loadingTanks ? (
       <div className="col-span-2 text-center py-8 text-txt-muted">Loading tanks...</div>
      ) : filteredTanks.length === 0 ? (
       <div className="col-span-2 text-center py-8 text-txt-muted">No tanks found</div>
      ) : (
       filteredTanks.map((tank) => {
        const spirit = tank.internalSpiritType || tank.spirit || '—'
        const lastDeposit = formatDate(tank.lastDeposit || tank.lastDepositDate)
        const pc = formatNumber(tank.currentPG || tank.pc)
        const laa = formatNumber(tank.currentLAA || tank.laa)
        const proof = formatNumber(tank.currentPF || tank.proof)
        const abv = formatNumber(tank.currentABV || tank.abv)
        
        return (
         <div 
          key={tank.id} 
          className="border border-accent-gold/30 rounded-card p-4 bg-raised hover:border-accent-gold/50 transition-colors cursor-pointer"
          onClick={() => {
           // TODO: Handle tank selection
           console.log('Selected tank:', tank)
          }}
         >
          <div className="font-semibold text-txt-primary text-lg mb-2">{tank.name || 'Unnamed Tank'}</div>
          <div className="text-sm text-txt-primary">
           <span className="text-txt-secondary">Spirit: </span>
           <span>{spirit}</span>
           {' '}
           <span className="text-txt-secondary">Last Deposit: </span>
           <span>{lastDeposit}</span>
           {' '}
           <span className="text-txt-secondary">PC: </span>
           <span>{pc}</span>
           {' '}
           <span className="text-txt-secondary">LAA: </span>
           <span>{laa}</span>
           {' '}
           <span className="text-txt-secondary">Proof: </span>
           <span>{proof}</span>
           {' '}
           <span className="text-txt-secondary">ABV: </span>
           <span>{abv}</span>
          </div>
         </div>
        )
       })
      )}
     </div>
    </div>

    {/* Section 3: Produced Cases and Bottles */}
    <div className="space-y-4">
     <h2 className="text-xl font-semibold text-txt-primary">Produced Cases and Bottles</h2>
     
     {/* Table Header */}
     <div className="overflow-x-auto">
      <table className="w-full border-collapse">
       <thead className="bg-raised">
        <tr>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Product Master</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Internal Spirit Type</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Bottle PF/ABV</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Bottle Size</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">BTLS/CS</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Made</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Last SN</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Start SN</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">End SN</th>
         <th className="px-3 py-2 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider border-b border-border">Suffix</th>
        </tr>
       </thead>
       <tbody>
        {/* Empty state - no data rows yet */}
        <tr>
         <td colSpan="10" className="px-3 py-8 text-center text-txt-muted text-sm">
          No products added yet
         </td>
        </tr>
       </tbody>
      </table>
     </div>

     {/* Input Fields */}
     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Lot Name
       </label>
       <input
        type="text"
        name="lotName"
        value={formData.lotName}
        onChange={handleInputChange}
        className="w-full px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
       />
      </div>

      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Bottling Number <span className="text-red-500">*</span>
       </label>
       <input
        type="text"
        name="bottlingNumber"
        value={formData.bottlingNumber}
        onChange={handleInputChange}
        className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
         errors.bottlingNumber
          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
          : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
        }`}
       />
       {errors.bottlingNumber && (
        <p className="mt-1 text-sm text-red-500">{errors.bottlingNumber}</p>
       )}
      </div>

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
         className="w-full px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20 pr-20"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
         <button
          type="button"
          className="text-txt-muted hover:text-txt-primary transition-colors"
          onClick={() => {
           // TODO: Open date picker
           console.log('Open date picker')
          }}
         >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
         </button>
         <button
          type="button"
          className="text-txt-muted hover:text-txt-primary transition-colors"
          onClick={() => {
           // TODO: Open time picker
           console.log('Open time picker')
          }}
         >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
         </button>
        </div>
       </div>
      </div>

      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Bottling Line
       </label>
       <input
        type="text"
        name="bottlingLine"
        value={formData.bottlingLine}
        onChange={handleInputChange}
        className="w-full px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
       />
      </div>
     </div>

     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Notes
      </label>
      <textarea
       name="notes"
       value={formData.notes}
       onChange={handleInputChange}
       rows={4}
       className="w-full px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20 resize-y"
       placeholder="Enter notes..."
      />
     </div>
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

export default NewBottlingRun
