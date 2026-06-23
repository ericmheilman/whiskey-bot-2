import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewToteTIBIn() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 // Reference data state
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [accounts, setAccounts] = useState([])
 const [tanks, setTanks] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)
 const [loadingAccounts, setLoadingAccounts] = useState(false)
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [submitting, setSubmitting] = useState(false)

 // Spirit type search/filter state
 const [spiritTypeSearch, setSpiritTypeSearch] = useState('')
 const [spiritTypePage, setSpiritTypePage] = useState(0)
 const SPIRIT_TYPES_PER_PAGE = 10

 // Form state
 const [formData, setFormData] = useState({
  timestamp: new Date().toLocaleString('en-US', {
   month: 'numeric',
   day: 'numeric',
   year: 'numeric',
   hour: 'numeric',
   minute: '2-digit',
   hour12: true
  }),
  fromDSP: '',
  receivedFromCustoms: false,
  reasonForTransfer: '',
  refNumber: '',
  poNumber: '',
  tibInNumber: '',
  internalLotName: '',
  internalSpiritType: '',
  quantityUnit: 'PG', // PG or LAA
  quantity: '0.00',
  proofUnit: 'PF', // PF or ABV
  proof: '0.00',
  totalSpiritsCost: '0.00',
  totalShippingCost: '0.00',
  description: '',
  targetAccount: '',
  spiritsOwner: '',
  tankName: '',
  tankCapacity: '0.00',
  tareWeight: '0.00',
  selectExistingTank: '',
  // Spirit Age fields
  spiritAgeYears: '',
  spiritAgeMonths: '',
  spiritAgeDays: '',
  spiritAgeDate: ''
 })

 const [errors, setErrors] = useState({})

 // Load reference data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadInternalSpiritTypes()
   loadAccounts()
   loadTanks()
  } else {
   const timer = setTimeout(() => {
    if (userId) {
     loadInternalSpiritTypes()
     loadAccounts()
     loadTanks()
    } else {
     setLoadingSpiritTypes(false)
     setLoadingAccounts(false)
     setLoadingTanks(false)
    }
   }, 500)
   return () => clearTimeout(timer)
  }
 }, [userId])

 const loadInternalSpiritTypes = async () => {
  if (!userId) {
   setLoadingSpiritTypes(false)
   setInternalSpiritTypes([])
   return
  }
  try {
   setLoadingSpiritTypes(true)
   const items = await dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => [])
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

 const loadAccounts = async () => {
  if (!userId) {
   setLoadingAccounts(false)
   setAccounts([])
   return
  }
  try {
   setLoadingAccounts(true)
   const items = await dynamoDBService.scanTable('accounts', userId).catch(() => [])
   items.sort((a, b) => (a.name || a.accountName || '').localeCompare(b.name || b.accountName || ''))
   setAccounts(items)
  } catch (err) {
   console.error('Error loading accounts:', err)
   setAccounts([])
  } finally {
   setLoadingAccounts(false)
  }
 }

 const loadTanks = async () => {
  if (!userId) {
   setLoadingTanks(false)
   setTanks([])
   return
  }
  try {
   setLoadingTanks(true)
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   items.sort((a, b) => (a.name || a.tankName || '').localeCompare(b.name || b.tankName || ''))
   setTanks(items)
  } catch (err) {
   console.error('Error loading tanks:', err)
   setTanks([])
  } finally {
   setLoadingTanks(false)
  }
 }

 // Filter and paginate spirit types
 const filteredSpiritTypes = internalSpiritTypes.filter(st => {
  const name = (st.internalSpiritType || '').toLowerCase()
  return name.includes(spiritTypeSearch.toLowerCase())
 })
 const totalSpiritTypePages = Math.max(1, Math.ceil(filteredSpiritTypes.length / SPIRIT_TYPES_PER_PAGE))
 const paginatedSpiritTypes = filteredSpiritTypes.slice(
  spiritTypePage * SPIRIT_TYPES_PER_PAGE,
  (spiritTypePage + 1) * SPIRIT_TYPES_PER_PAGE
 )

 const handleInputChange = (e) => {
  const { name, value, type, checked } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: type === 'checkbox' ? checked : value
  }))
  // Clear error for this field
  if (errors[name]) {
   setErrors(prev => {
    const newErrors = { ...prev }
    delete newErrors[name]
    return newErrors
   })
  }
 }

 const handleSpiritTypeSelect = (spiritType) => {
  setFormData(prev => ({
   ...prev,
   internalSpiritType: spiritType.internalSpiritType || spiritType.id
  }))
  if (errors.internalSpiritType) {
   setErrors(prev => {
    const newErrors = { ...prev }
    delete newErrors.internalSpiritType
    return newErrors
   })
  }
 }

 const handleExistingTankSelect = (e) => {
  const tankId = e.target.value
  setFormData(prev => ({
   ...prev,
   selectExistingTank: tankId
  }))

  // Auto-fill tank details if an existing tank is selected
  if (tankId) {
   const tank = tanks.find(t => t.id === tankId || (t.name || t.tankName) === tankId)
   if (tank) {
    setFormData(prev => ({
     ...prev,
     selectExistingTank: tankId,
     tankName: tank.name || tank.tankName || '',
     tankCapacity: tank.capacity || tank.tankCapacity || '0.00',
     tareWeight: tank.tareWeight || '0.00'
    }))
   }
  }
 }

 const validateForm = () => {
  const newErrors = {}

  if (!formData.internalSpiritType) {
   newErrors.internalSpiritType = 'Internal Spirit Type is required'
  }

  setErrors(newErrors)
  const isValid = Object.keys(newErrors).length === 0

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

 const handleSubmit = async (receiveMore = false) => {
  if (!userId) {
   alert('You must be signed in to save a TIB In record.')
   return
  }

  if (!validateForm()) {
   return
  }

  setSubmitting(true)

  try {
   const tibInData = {
    id: crypto.randomUUID(),
    tibType: 'Tote',
    timestamp: formData.timestamp,
    fromDSP: formData.fromDSP,
    receivedFromCustoms: formData.receivedFromCustoms,
    reasonForTransfer: formData.reasonForTransfer,
    refNumber: formData.refNumber,
    poNumber: formData.poNumber,
    tibInNumber: formData.tibInNumber,
    internalLotName: formData.internalLotName,
    internalSpiritType: formData.internalSpiritType,
    quantityUnit: formData.quantityUnit,
    quantity: parseFloat(formData.quantity) || 0,
    proofUnit: formData.proofUnit,
    proof: parseFloat(formData.proof) || 0,
    totalSpiritsCost: parseFloat(formData.totalSpiritsCost) || 0,
    totalShippingCost: parseFloat(formData.totalShippingCost) || 0,
    description: formData.description,
    targetAccount: formData.targetAccount,
    spiritsOwner: formData.spiritsOwner,
    tankName: formData.tankName,
    tankCapacity: parseFloat(formData.tankCapacity) || 0,
    tareWeight: parseFloat(formData.tareWeight) || 0,
    selectedTankId: formData.selectExistingTank || '',
    spiritAge: {
     years: formData.spiritAgeYears ? parseInt(formData.spiritAgeYears) : null,
     months: formData.spiritAgeMonths ? parseInt(formData.spiritAgeMonths) : null,
     days: formData.spiritAgeDays ? parseInt(formData.spiritAgeDays) : null,
     date: formData.spiritAgeDate || ''
    },
    status: 'received',
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_in_transactions', tibInData, userId)

   if (receiveMore) {
    // Reset form for another entry but keep some common fields
    setFormData(prev => ({
     ...prev,
     timestamp: new Date().toLocaleString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
     }),
     refNumber: '',
     poNumber: '',
     tibInNumber: '',
     internalLotName: '',
     quantity: '0.00',
     proof: '0.00',
     totalSpiritsCost: '0.00',
     totalShippingCost: '0.00',
     description: '',
     tankName: '',
     tankCapacity: '0.00',
     tareWeight: '0.00',
     selectExistingTank: '',
     spiritAgeYears: '',
     spiritAgeMonths: '',
     spiritAgeDays: '',
     spiritAgeDate: ''
    }))
    alert('TIB In record saved! You can enter another one.')
   } else {
    alert('TIB In record saved successfully!')
    navigate('/transfer-in-bond/tib-in-log')
   }
  } catch (err) {
   console.error('Error saving TIB In record:', err)
   alert(`Failed to save TIB In record: ${err.message}`)
  } finally {
   setSubmitting(false)
  }
 }

 const handleCancel = () => {
  navigate('/transfer-in-bond/tib-in-log')
 }

 return (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8 text-center">
    <h1 className="page-header-title mb-2">
     Create Incoming Transfer (Tote)
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8">
    <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
     {/* Two Column Layout */}
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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

       {/* From DSP */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         From DSP
        </label>
        <input
         type="text"
         name="fromDSP"
         value={formData.fromDSP}
         onChange={handleInputChange}
         placeholder="Enter DSP number..."
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Received From Customs */}
       <div className="flex items-center gap-3">
        <input
         type="checkbox"
         name="receivedFromCustoms"
         checked={formData.receivedFromCustoms}
         onChange={handleInputChange}
         className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
        />
        <label className="text-txt-secondary font-semibold">
         Received From Customs
        </label>
       </div>

       {/* Reason for Transfer */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Reason for Transfer
        </label>
        <input
         type="text"
         name="reasonForTransfer"
         value={formData.reasonForTransfer}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Ref Number */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Ref Number
        </label>
        <input
         type="text"
         name="refNumber"
         value={formData.refNumber}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>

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

       {/* TIB In Number */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         TIB In Number
        </label>
        <input
         type="text"
         name="tibInNumber"
         value={formData.tibInNumber}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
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

      {/* Right Column */}
      <div className="space-y-6">
       {/* PG or LAA Toggle */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Quantity
        </label>
        <div className="flex gap-2 items-center">
         <input
          type="text"
          inputMode="decimal"
          name="quantity"
          value={formData.quantity}
          onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
          onChange={handleInputChange}
          className="min-w-0 flex-1 px-4 py-3 input-dark"
         />
         <div className="flex shrink-0">
          <button
           type="button"
           onClick={() => setFormData(prev => ({ ...prev, quantityUnit: 'PG' }))}
           className={`px-4 py-3 border border-r-0 rounded-l-button transition-colors font-medium ${
            formData.quantityUnit === 'PG'
             ? 'bg-accent-gold text-txt-inverse border-accent-gold'
             : 'bg-raised text-txt-secondary border-border hover:bg-base/30'
           }`}
          >
           PG
          </button>
          <button
           type="button"
           onClick={() => setFormData(prev => ({ ...prev, quantityUnit: 'LAA' }))}
           className={`px-4 py-3 border rounded-r-button transition-colors font-medium ${
            formData.quantityUnit === 'LAA'
             ? 'bg-accent-gold text-txt-inverse border-accent-gold'
             : 'bg-raised text-txt-secondary border-border hover:bg-base/30'
           }`}
          >
           LAA
          </button>
         </div>
        </div>
       </div>

       {/* PF or ABV Toggle */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Proof
        </label>
        <div className="flex gap-2 items-center">
         <input
          type="text"
          inputMode="decimal"
          name="proof"
          value={formData.proof}
          onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
          onChange={handleInputChange}
          className="min-w-0 flex-1 px-4 py-3 input-dark"
         />
         <div className="flex shrink-0">
          <button
           type="button"
           onClick={() => setFormData(prev => ({ ...prev, proofUnit: 'PF' }))}
           className={`px-4 py-3 border border-r-0 rounded-l-button transition-colors font-medium ${
            formData.proofUnit === 'PF'
             ? 'bg-accent-gold text-txt-inverse border-accent-gold'
             : 'bg-raised text-txt-secondary border-border hover:bg-base/30'
           }`}
          >
           PF
          </button>
          <button
           type="button"
           onClick={() => setFormData(prev => ({ ...prev, proofUnit: 'ABV' }))}
           className={`px-4 py-3 border rounded-r-button transition-colors font-medium ${
            formData.proofUnit === 'ABV'
             ? 'bg-accent-gold text-txt-inverse border-accent-gold'
             : 'bg-raised text-txt-secondary border-border hover:bg-base/30'
           }`}
          >
           ABV
          </button>
         </div>
        </div>
       </div>

       {/* Total Spirits Cost */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Total Spirits Cost
        </label>
        <div className="relative">
         <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-txt-muted">$</span>
         <input
          type="text"
          inputMode="decimal"
          name="totalSpiritsCost"
          value={formData.totalSpiritsCost}
          onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
          onChange={handleInputChange}
          className="w-full pl-8 pr-4 py-3 input-dark"
         />
        </div>
       </div>

       {/* Total Shipping Cost */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Total Shipping Cost
        </label>
        <div className="relative">
         <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-txt-muted">$</span>
         <input
          type="text"
          inputMode="decimal"
          name="totalShippingCost"
          value={formData.totalShippingCost}
          onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
          onChange={handleInputChange}
          className="w-full pl-8 pr-4 py-3 input-dark"
         />
        </div>
       </div>

       {/* Description */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Description
        </label>
        <textarea
         name="description"
         value={formData.description}
         onChange={handleInputChange}
         rows={3}
         className="w-full px-4 py-3 input-dark resize-y"
         placeholder="Enter description..."
        />
       </div>

       {/* Target Account */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Target Account
        </label>
        <select
         name="targetAccount"
         value={formData.targetAccount}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        >
         <option value="">Select Account...</option>
         {loadingAccounts ? (
          <option value="" disabled>Loading accounts...</option>
         ) : (
          accounts.map((account) => (
           <option key={account.id || account.name || account.accountName} value={account.name || account.accountName || account.id}>
            {account.name || account.accountName || account.id}
           </option>
          ))
         )}
        </select>
       </div>

       {/* Spirits Owner */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Spirits Owner
        </label>
        <input
         type="text"
         name="spiritsOwner"
         value={formData.spiritsOwner}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Internal Spirit Type - Full Width Section */}
     <div className="pt-6 section-divider">
      <label className="block text-txt-secondary font-semibold mb-2">
       Internal Spirit Type <span className="text-red-500">*</span>
      </label>
      {errors.internalSpiritType && (
       <p className="mb-2 text-sm text-red-500">{errors.internalSpiritType}</p>
      )}

      {/* Search Box */}
      <input
       type="text"
       value={spiritTypeSearch}
       onChange={(e) => {
        setSpiritTypeSearch(e.target.value)
        setSpiritTypePage(0)
       }}
       placeholder="Search spirit types..."
       className="w-full px-4 py-3 input-dark mb-3"
      />

      {/* Spirit Type List */}
      <div className="border border-border rounded-button overflow-hidden">
       {loadingSpiritTypes ? (
        <div className="px-4 py-8 text-center text-txt-muted">
         Loading spirit types...
        </div>
       ) : filteredSpiritTypes.length === 0 ? (
        <div className="px-4 py-8 text-center text-txt-muted">
         No spirit types found. Create some in Setup.
        </div>
       ) : (
        <>
         <div className="divide-y divide-border-subtle">
          {paginatedSpiritTypes.map((st) => {
           const name = st.internalSpiritType || st.id
           const isSelected = formData.internalSpiritType === name
           return (
            <button
             key={st.id || name}
             type="button"
             onClick={() => handleSpiritTypeSelect(st)}
             className={`w-full text-left px-4 py-3 transition-colors ${
              isSelected
               ? 'bg-accent-gold/20 text-txt-primary font-semibold'
               : 'bg-raised text-txt-primary hover:bg-base/30'
             }`}
            >
             {name}
            </button>
           )
          })}
         </div>

         {/* Pagination */}
         {totalSpiritTypePages > 1 && (
          <div className="flex items-center justify-between px-4 py-2 bg-base/30 border-t border-border">
           <button
            type="button"
            onClick={() => setSpiritTypePage(prev => Math.max(0, prev - 1))}
            disabled={spiritTypePage === 0}
            className="px-3 py-1 text-sm text-txt-secondary hover:text-txt-primary disabled:opacity-50 disabled:cursor-not-allowed"
           >
            Previous
           </button>
           <span className="text-sm text-txt-muted">
            Page {spiritTypePage + 1} of {totalSpiritTypePages}
           </span>
           <button
            type="button"
            onClick={() => setSpiritTypePage(prev => Math.min(totalSpiritTypePages - 1, prev + 1))}
            disabled={spiritTypePage >= totalSpiritTypePages - 1}
            className="px-3 py-1 text-sm text-txt-secondary hover:text-txt-primary disabled:opacity-50 disabled:cursor-not-allowed"
           >
            Next
           </button>
          </div>
         )}
        </>
       )}
      </div>

      {formData.internalSpiritType && (
       <p className="mt-2 text-sm text-txt-muted">
        Selected: <span className="font-semibold text-txt-primary">{formData.internalSpiritType}</span>
       </p>
      )}
     </div>

     {/* Tank Details - Full Width Section */}
     <div className="pt-6 section-divider">
      <h2 className="text-heading text-txt-secondary mb-4">Tank Details</h2>

      {/* Select Existing Tank */}
      <div className="mb-6">
       <label className="block text-txt-secondary font-semibold mb-2">
        Select Existing Tank
       </label>
       <select
        name="selectExistingTank"
        value={formData.selectExistingTank}
        onChange={handleExistingTankSelect}
        className="w-full max-w-sm px-4 py-3 input-dark"
       >
        <option value="">New Tank / Manual Entry</option>
        {loadingTanks ? (
         <option value="" disabled>Loading tanks...</option>
        ) : (
         tanks.map((tank) => (
          <option key={tank.id} value={tank.id}>
           {tank.name || tank.tankName || tank.id}
          </option>
         ))
        )}
       </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
       {/* Tank Name */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Tank Name
        </label>
        <input
         type="text"
         name="tankName"
         value={formData.tankName}
         onChange={handleInputChange}
         placeholder="Enter tank name..."
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Tank Capacity */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Tank Capacity
        </label>
        <input
         type="text"
         inputMode="decimal"
         name="tankCapacity"
         value={formData.tankCapacity}
         onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Tare Weight */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Tare Weight
        </label>
        <input
         type="text"
         inputMode="decimal"
         name="tareWeight"
         value={formData.tareWeight}
         onFocus={(e) => { if (e.target.value === '0.00') e.target.select() }}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Spirit Age - Full Width Section */}
     <div className="pt-6 section-divider">
      <h2 className="text-heading text-txt-secondary mb-4">Spirit Age</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
       {/* Years */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Years
        </label>
        <input
         type="number"
         name="spiritAgeYears"
         value={formData.spiritAgeYears}
         onChange={handleInputChange}
         min="0"
         placeholder="0"
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Months */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Months
        </label>
        <input
         type="number"
         name="spiritAgeMonths"
         value={formData.spiritAgeMonths}
         onChange={handleInputChange}
         min="0"
         max="11"
         placeholder="0"
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Days */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Days
        </label>
        <input
         type="number"
         name="spiritAgeDays"
         value={formData.spiritAgeDays}
         onChange={handleInputChange}
         min="0"
         max="31"
         placeholder="0"
         className="w-full px-4 py-3 input-dark"
        />
       </div>

       {/* Age Date */}
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Age Date
        </label>
        <input
         type="date"
         name="spiritAgeDate"
         value={formData.spiritAgeDate}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Action Buttons */}
     <div className="flex flex-wrap justify-start gap-4 pt-8 mt-8 section-divider">
      <button
       type="button"
       onClick={() => handleSubmit(true)}
       disabled={submitting}
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
      >
       {submitting ? 'Saving...' : 'Receive More'}
      </button>
      <button
       type="button"
       onClick={() => handleSubmit(false)}
       disabled={submitting}
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
      >
       {submitting ? 'Saving...' : 'Receive and Done'}
      </button>
      <button
       type="button"
       onClick={handleCancel}
       disabled={submitting}
       className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold disabled:opacity-50"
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

export default NewToteTIBIn
