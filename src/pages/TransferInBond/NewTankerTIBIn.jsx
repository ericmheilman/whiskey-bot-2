import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewTankerTIBIn() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)
 const [spiritTypeSearch, setSpiritTypeSearch] = useState('')
 const [spiritTypePage, setSpiritTypePage] = useState(1)
 const [spiritTypeItemsPerPage] = useState(20)
 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [accounts, setAccounts] = useState([])
 const [loadingAccounts, setLoadingAccounts] = useState(false)
 const [owners, setOwners] = useState([])
 const [loadingOwners, setLoadingOwners] = useState(false)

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
  spiritsReceivedFromCustomsCustody: false,
  receivedFromCustoms: false,
  reasonForTransfer: '',
  refNumber: '',
  poNumber: '',
  tinNumber: '',
  internalLotName: '',
  internalSpiritType: '',
  internalSpiritTypeName: '',
  proofOfLAA: '',
  proofOfLAAUnit: 'PF',
  proofOnEntry: '',
  proofOnEntryUnit: 'PF',
  totalSpiritsCost: '0.00',
  totalShippingCost: '0.00',
  description: '',
  destinationTank: '',
  destinationTankActive: true,
  targetAccount: 'Storage',
  spiritsOwner: '',
  spiritAgeYears: '',
  spiritAgeMonths: '',
  spiritAgeDays: ''
 })

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadDsps()
   loadInternalSpiritTypes()
   loadTanks()
   loadAccounts()
   loadOwners()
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

 const loadInternalSpiritTypes = async () => {
  if (!userId) {
   setLoadingSpiritTypes(false)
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

 const loadTanks = async () => {
  if (!userId) {
   setLoadingTanks(false)
   return
  }
  try {
   setLoadingTanks(true)
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   items.sort((a, b) => {
    const orderA = a.sortOrder || 999
    const orderB = b.sortOrder || 999
    if (orderA !== orderB) return orderA - orderB
    return (a.name || '').localeCompare(b.name || '')
   })
   setTanks(items)
  } catch (err) {
   console.error('Error loading tanks:', err)
   setTanks([])
  } finally {
   setLoadingTanks(false)
  }
 }

 const loadAccounts = async () => {
  if (!userId) {
   setLoadingAccounts(false)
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

 const loadOwners = async () => {
  if (!userId) {
   setLoadingOwners(false)
   return
  }
  try {
   setLoadingOwners(true)
   const items = await dynamoDBService.scanTable('owners', userId).catch(() => [])
   items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
   setOwners(items)
  } catch (err) {
   console.error('Error loading owners:', err)
   setOwners([])
  } finally {
   setLoadingOwners(false)
  }
 }

 const handleInputChange = (e) => {
  const { name, value, type, checked } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: type === 'checkbox' ? checked : value
  }))
 }

 const handleSpiritTypeSelect = (spiritType) => {
  setFormData(prev => ({
   ...prev,
   internalSpiritType: spiritType.id,
   internalSpiritTypeName: spiritType.internalSpiritType || spiritType.name || ''
  }))
  setSpiritTypeSearch('')
 }

 // Filter and paginate spirit types
 const filteredSpiritTypes = internalSpiritTypes.filter(st => 
  !spiritTypeSearch || 
  (st.internalSpiritType || '').toLowerCase().includes(spiritTypeSearch.toLowerCase())
 )
 const totalSpiritTypePages = Math.ceil(filteredSpiritTypes.length / spiritTypeItemsPerPage)
 const startIndex = (spiritTypePage - 1) * spiritTypeItemsPerPage
 const endIndex = startIndex + spiritTypeItemsPerPage
 const paginatedSpiritTypes = filteredSpiritTypes.slice(startIndex, endIndex)

 const handleReceiveMore = async (e) => {
  e.preventDefault()
  await handleSubmit(false)
 }

 const handleReceiveAndDone = async (e) => {
  e.preventDefault()
  await handleSubmit(true)
 }

 const handleSubmit = async (isDone) => {
  if (!userId) {
   alert('You must be signed in to create incoming transfers.')
   return
  }

  try {
   const transferData = {
    id: crypto.randomUUID(),
    type: 'Tanker TIB In',
    timestamp: formData.timestamp,
    fromDSP: formData.fromDSP,
    spiritsReceivedFromCustomsCustody: formData.spiritsReceivedFromCustomsCustody,
    receivedFromCustoms: formData.receivedFromCustoms,
    reasonForTransfer: formData.reasonForTransfer || '',
    refNumber: formData.refNumber || '',
    poNumber: formData.poNumber || '',
    tinNumber: formData.tinNumber || '',
    internalLotName: formData.internalLotName || '',
    internalSpiritType: formData.internalSpiritType,
    internalSpiritTypeName: formData.internalSpiritTypeName,
    proofOfLAA: parseFloat(formData.proofOfLAA || 0),
    proofOfLAAUnit: formData.proofOfLAAUnit,
    proofOnEntry: parseFloat(formData.proofOnEntry || 0),
    proofOnEntryUnit: formData.proofOnEntryUnit,
    totalSpiritsCost: parseFloat(formData.totalSpiritsCost || 0),
    totalShippingCost: parseFloat(formData.totalShippingCost || 0),
    description: formData.description || '',
    destinationTank: formData.destinationTank,
    destinationTankActive: formData.destinationTankActive,
    targetAccount: formData.targetAccount,
    spiritsOwner: formData.spiritsOwner,
    spiritAgeYears: formData.spiritAgeYears ? parseInt(formData.spiritAgeYears) : null,
    spiritAgeMonths: formData.spiritAgeMonths ? parseInt(formData.spiritAgeMonths) : null,
    spiritAgeDays: formData.spiritAgeDays ? parseInt(formData.spiritAgeDays) : null,
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_in_logs', transferData, userId)

   if (isDone) {
    alert('Incoming transfer created successfully!')
    navigate('/transfer-in-bond/tib-in-log')
   } else {
    // Reset form for next entry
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
     totalSpiritsCost: '0.00',
     totalShippingCost: '0.00'
    }))
    alert('Transfer saved. You can add another transfer.')
   }
  } catch (err) {
   console.error('Error creating incoming transfer:', err)
   alert(`Failed to create incoming transfer: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/transfer-in-bond/tib-in-log')
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Create Incoming Transfer
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    <form className="space-y-6">
     {/* General Information Section */}
     <div className="space-y-6">
      <h2 className="text-heading text-txt-secondary mb-4">General Information</h2>
      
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
       <p className="mt-1 text-sm text-txt-muted">
        Don't forget to change the Transfer Date if the Receipt Date is in the past.
       </p>
      </div>

      {/* From DSP */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        From DSP
       </label>
       <select
        name="fromDSP"
        value={formData.fromDSP}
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

      {/* Checkboxes */}
      <div className="space-y-2">
       <label className="flex items-center gap-3 cursor-pointer">
        <input
         type="checkbox"
         name="spiritsReceivedFromCustomsCustody"
         checked={formData.spiritsReceivedFromCustomsCustody}
         onChange={handleInputChange}
         className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
        />
        <span className="text-txt-secondary font-medium">Spirits received from Customs custody</span>
       </label>
       <label className="flex items-center gap-3 cursor-pointer">
        <input
         type="checkbox"
         name="receivedFromCustoms"
         checked={formData.receivedFromCustoms}
         onChange={handleInputChange}
         className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
        />
        <span className="text-txt-secondary font-medium">Received from Customs</span>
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

      {/* Ref. Number, PO Number, TIN Number, Internal Lot Name */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Ref. Number
        </label>
        <input
         type="text"
         name="refNumber"
         value={formData.refNumber}
         onChange={handleInputChange}
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         PO Number
        </label>
        <input
         type="text"
         name="poNumber"
         value={formData.poNumber}
         onChange={handleInputChange}
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         TIN Number
        </label>
        <input
         type="text"
         name="tinNumber"
         value={formData.tinNumber}
         onChange={handleInputChange}
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Internal Lot Name
        </label>
        <input
         type="text"
         name="internalLotName"
         value={formData.internalLotName}
         onChange={handleInputChange}
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Spirit Type and Details Section */}
     <div className="pt-6 section-divider space-y-6">
      <h2 className="text-heading text-txt-secondary mb-4">Spirit Type and Details</h2>
      
      {/* Internal Spirit Type */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Internal Spirit Type
       </label>
       <div className="flex gap-2">
        <input
         type="text"
         value={spiritTypeSearch}
         onChange={(e) => {
          setSpiritTypeSearch(e.target.value)
          setSpiritTypePage(1)
         }}
         placeholder="Search spirit types..."
         className="flex-1 px-4 py-3 input-dark"
        />
        <button
         type="button"
         className="px-4 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
        >
         Search
        </button>
       </div>
       
       {/* Spirit Type List */}
       {spiritTypeSearch && (
        <div className="mt-4 bg-raised border border-border rounded-button max-h-64 overflow-auto">
         {loadingSpiritTypes ? (
          <div className="p-4 text-center text-txt-muted">Loading...</div>
         ) : paginatedSpiritTypes.length === 0 ? (
          <div className="p-4 text-center text-txt-muted">No spirit types found</div>
         ) : (
          <>
           <div className="divide-y divide-border-subtle">
            {paginatedSpiritTypes.map((spiritType) => (
             <button
              key={spiritType.id}
              type="button"
              onClick={() => handleSpiritTypeSelect(spiritType)}
              className="w-full px-4 py-2 text-left hover:bg-base/30 transition-colors text-txt-primary"
             >
              {spiritType.internalSpiritType || spiritType.name || 'Unnamed Spirit Type'}
             </button>
            ))}
           </div>
           {totalSpiritTypePages > 1 && (
            <div className="px-4 py-2 border-t border-border-subtle flex items-center justify-between text-sm text-txt-muted">
             <button
              type="button"
              onClick={() => setSpiritTypePage(p => Math.max(1, p - 1))}
              disabled={spiritTypePage === 1}
              className="px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed hover:text-txt-primary"
             >
              &lt;
             </button>
             <span>
              {startIndex + 1}-{Math.min(endIndex, filteredSpiritTypes.length)} of {filteredSpiritTypes.length} items
             </span>
             <button
              type="button"
              onClick={() => setSpiritTypePage(p => Math.min(totalSpiritTypePages, p + 1))}
              disabled={spiritTypePage === totalSpiritTypePages}
              className="px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed hover:text-txt-primary"
             >
              &gt;
             </button>
            </div>
           )}
          </>
         )}
        </div>
       )}
       
       {formData.internalSpiritTypeName && (
        <div className="mt-2 px-4 py-2 bg-raised border border-border rounded-button text-txt-primary">
         Selected: {formData.internalSpiritTypeName}
        </div>
       )}
      </div>

      {/* Proof of LAA */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Proof of LAA
       </label>
       <div className="flex gap-2 items-center">
        <input
         type="number"
         name="proofOfLAA"
         value={formData.proofOfLAA}
         onChange={handleInputChange}
         step="0.1"
         min="0"
         className="flex-1 px-4 py-3 input-dark"
        />
        <div className="flex border border-border rounded-button overflow-hidden">
         <button
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, proofOfLAAUnit: 'PF' }))}
          className={`px-4 py-3 transition-colors font-medium ${
           formData.proofOfLAAUnit === 'PF'
            ? 'bg-accent-gold text-txt-inverse'
            : 'bg-raised text-txt-secondary hover:bg-base/30'
          }`}
         >
          PF
         </button>
         <button
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, proofOfLAAUnit: 'LAA' }))}
          className={`px-4 py-3 transition-colors font-medium ${
           formData.proofOfLAAUnit === 'LAA'
            ? 'bg-accent-gold text-txt-inverse'
            : 'bg-raised text-txt-secondary hover:bg-base/30'
          }`}
         >
          LAA
         </button>
        </div>
       </div>
       <p className="mt-1 text-sm text-txt-muted">
        Enter true proof to one decimal place. Additional decimals will be rounded to the nearest tenth.
       </p>
      </div>

      {/* Proof on Entry */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Proof on Entry
       </label>
       <div className="flex gap-2 items-center">
        <input
         type="number"
         name="proofOnEntry"
         value={formData.proofOnEntry}
         onChange={handleInputChange}
         step="0.1"
         min="0"
         className="flex-1 px-4 py-3 input-dark"
        />
        <div className="flex border border-border rounded-button overflow-hidden">
         <button
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, proofOnEntryUnit: 'PF' }))}
          className={`px-4 py-3 transition-colors font-medium ${
           formData.proofOnEntryUnit === 'PF'
            ? 'bg-accent-gold text-txt-inverse'
            : 'bg-raised text-txt-secondary hover:bg-base/30'
          }`}
         >
          PF
         </button>
         <button
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, proofOnEntryUnit: 'LAA' }))}
          className={`px-4 py-3 transition-colors font-medium ${
           formData.proofOnEntryUnit === 'LAA'
            ? 'bg-accent-gold text-txt-inverse'
            : 'bg-raised text-txt-secondary hover:bg-base/30'
          }`}
         >
          LAA
         </button>
        </div>
       </div>
      </div>
     </div>

     {/* Cost Information Section */}
     <div className="pt-6 section-divider space-y-6">
      <h2 className="text-heading text-txt-secondary mb-4">Cost Information</h2>
      <p className="text-sm text-txt-muted">
       If you are receiving Multiple Totes, Barrels, or Tankers on One Delivery, enter in the Total $ Costs for just this one receipt. Example, enter in the $ Spirits Cost + $ Shipping Cost per tote.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Total Spirits Cost
        </label>
        <input
         type="number"
         name="totalSpiritsCost"
         value={formData.totalSpiritsCost}
         onChange={handleInputChange}
         step="0.01"
         min="0"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Total Shipping Cost
        </label>
        <input
         type="number"
         name="totalShippingCost"
         value={formData.totalShippingCost}
         onChange={handleInputChange}
         step="0.01"
         min="0"
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Destination and Ownership Section */}
     <div className="pt-6 section-divider space-y-6">
      <h2 className="text-heading text-txt-secondary mb-4">Destination and Ownership</h2>
      
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Description
       </label>
       <input
        type="text"
        name="description"
        value={formData.description}
        onChange={handleInputChange}
        placeholder="optional"
        className="w-full px-4 py-3 input-dark"
       />
      </div>

      {/* Destination Tank */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Destination Tank
       </label>
       <div className="flex gap-4 mb-2">
        <label className="flex items-center gap-2 cursor-pointer">
         <input
          type="radio"
          name="destinationTankActive"
          checked={formData.destinationTankActive === true}
          onChange={() => setFormData(prev => ({ ...prev, destinationTankActive: true }))}
          className="w-4 h-4 text-accent-gold focus:ring-accent-gold/20"
         />
         <span className="text-txt-secondary font-medium">Active</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
         <input
          type="radio"
          name="destinationTankActive"
          checked={formData.destinationTankActive === false}
          onChange={() => setFormData(prev => ({ ...prev, destinationTankActive: false }))}
          className="w-4 h-4 text-accent-gold focus:ring-accent-gold/20"
         />
         <span className="text-txt-secondary font-medium">Inactive</span>
        </label>
       </div>
       <select
        name="destinationTank"
        value={formData.destinationTank}
        onChange={handleInputChange}
        disabled={loadingTanks}
        className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingTanks ? 'Loading...' : tanks.length === 0 ? 'No tanks found' : 'Select Tank...'}
        </option>
        {tanks
         .filter(tank => formData.destinationTankActive ? (tank.status !== 'inactive') : (tank.status === 'inactive'))
         .map((tank) => (
          <option key={tank.id} value={tank.id}>
           {tank.name || 'Unnamed Tank'}
          </option>
         ))}
       </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Target Account
        </label>
        <select
         name="targetAccount"
         value={formData.targetAccount}
         onChange={handleInputChange}
         disabled={loadingAccounts}
         className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
        >
         <option value="Storage">Storage</option>
         {accounts.map((account) => (
          <option key={account.id} value={account.name || account.accountName || account.id}>
           {account.name || account.accountName || 'Unnamed Account'}
          </option>
         ))}
        </select>
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Spirits Owner
        </label>
        <select
         name="spiritsOwner"
         value={formData.spiritsOwner}
         onChange={handleInputChange}
         disabled={loadingOwners}
         className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
        >
         <option value="">
         {loadingOwners ? 'Loading...' : owners.length === 0 ? 'No owners found' : 'Select Owner'}
        </option>
         {owners.map((owner) => (
          <option key={owner.id} value={owner.id}>
           {owner.name || 'Unnamed Owner'}
          </option>
         ))}
        </select>
       </div>
      </div>
     </div>

     {/* Spirit Age Section */}
     <div className="pt-6 section-divider space-y-6">
      <h2 className="text-heading text-txt-secondary mb-4">Spirit Age</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Spirit Age (Yr)
        </label>
        <input
         type="number"
         name="spiritAgeYears"
         value={formData.spiritAgeYears}
         onChange={handleInputChange}
         min="0"
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Spirit Age (Mo)
        </label>
        <input
         type="number"
         name="spiritAgeMonths"
         value={formData.spiritAgeMonths}
         onChange={handleInputChange}
         min="0"
         max="11"
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
       <div>
        <label className="block text-txt-secondary font-semibold mb-2">
         Spirit Age (Days)
        </label>
        <input
         type="number"
         name="spiritAgeDays"
         value={formData.spiritAgeDays}
         onChange={handleInputChange}
         min="0"
         placeholder="optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Action Buttons */}
     <div className="flex justify-start gap-4 pt-6 section-divider">
      <button
       type="button"
       onClick={handleReceiveMore}
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
      >
       Receive More
      </button>
      <button
       type="button"
       onClick={handleReceiveAndDone}
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
      >
       Receive and Done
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

export default NewTankerTIBIn
