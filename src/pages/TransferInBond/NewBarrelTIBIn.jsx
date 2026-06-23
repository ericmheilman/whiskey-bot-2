import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewBarrelTIBIn() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)
 const [accounts, setAccounts] = useState([])
 const [loadingAccounts, setLoadingAccounts] = useState(false)
 const [owners, setOwners] = useState([])
 const [loadingOwners, setLoadingOwners] = useState(false)

 const emptyBarrelStock = [
  'New 30 G',
  'Used 53 G',
  'New 53 G',
  'Used 30 G',
  'New 15 G',
  'Used 15 G'
 ]

 const newUsedOptions = ['New', 'Used']
 const anticipatedUseOptions = ['Aging', 'Storage', 'Bottling', 'Other']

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
  receivedFromCustoms: '',
  reasonForTransfer: '',
  refNumber: '',
  poNumber: '',
  tinNumber: '1',
  internalLotName: '',
  totalSpiritsCost: '0.00',
  totalShippingCost: '0.00',
  description: '',
  internalSpiritType: '',
  poOrLAAEnabled: true,
  poOrLAA: '',
  pfOrABVEnabled: true,
  pfOrABV: '',
  targetAccount: 'Storage',
  originalDSP: '',
  spiritsOwner: '',
  emptyBarrelStock: 'New 30 G',
  newUsed: 'New',
  startBarrelNumber: 'B33',
  barrelQty: '0',
  tareWt: '0',
  tareWtUnit: 'Lbs',
  coopGaugeSize: '',
  coopGaugeSizeUnit: 'Gal',
  location: '',
  notes: '',
  anticipatedUse: '',
  originalFillDate: '01/01/2021',
  spiritAgeYears: '',
  spiritAgeMonths: '',
  spiritAgeDays: '',
  assignRackhouseSlot: false
 })

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadDsps()
   loadInternalSpiritTypes()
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

 const handleToggle = (field) => {
  setFormData(prev => ({
   ...prev,
   [field]: !prev[field]
  }))
 }

 const handleUnitToggle = (field, unit) => {
  setFormData(prev => ({
   ...prev,
   [field]: unit
  }))
 }

 const handleSubmit = async (e) => {
  e.preventDefault()
  
  if (!userId) {
   alert('You must be signed in to create incoming transfers.')
   return
  }

  try {
   const transferData = {
    id: crypto.randomUUID(),
    type: 'Barrel TIB In',
    timestamp: formData.timestamp,
    fromDSP: formData.fromDSP,
    receivedFromCustoms: formData.receivedFromCustoms,
    reasonForTransfer: formData.reasonForTransfer || '',
    refNumber: formData.refNumber || '',
    poNumber: formData.poNumber || '',
    tinNumber: formData.tinNumber || '',
    internalLotName: formData.internalLotName || '',
    totalSpiritsCost: parseFloat(formData.totalSpiritsCost || 0),
    totalShippingCost: parseFloat(formData.totalShippingCost || 0),
    description: formData.description || '',
    internalSpiritType: formData.internalSpiritType,
    poOrLAAEnabled: formData.poOrLAAEnabled,
    poOrLAA: parseFloat(formData.poOrLAA || 0),
    pfOrABVEnabled: formData.pfOrABVEnabled,
    pfOrABV: parseFloat(formData.pfOrABV || 0),
    targetAccount: formData.targetAccount,
    originalDSP: formData.originalDSP,
    spiritsOwner: formData.spiritsOwner,
    emptyBarrelStock: formData.emptyBarrelStock,
    newUsed: formData.newUsed,
    startBarrelNumber: formData.startBarrelNumber,
    barrelQty: parseInt(formData.barrelQty || 0),
    tareWt: parseFloat(formData.tareWt || 0),
    tareWtUnit: formData.tareWtUnit,
    coopGaugeSize: parseFloat(formData.coopGaugeSize || 0),
    coopGaugeSizeUnit: formData.coopGaugeSizeUnit,
    location: formData.location || '',
    notes: formData.notes || '',
    anticipatedUse: formData.anticipatedUse || '',
    originalFillDate: formData.originalFillDate,
    spiritAgeYears: formData.spiritAgeYears ? parseInt(formData.spiritAgeYears) : null,
    spiritAgeMonths: formData.spiritAgeMonths ? parseInt(formData.spiritAgeMonths) : null,
    spiritAgeDays: formData.spiritAgeDays ? parseInt(formData.spiritAgeDays) : null,
    assignRackhouseSlot: formData.assignRackhouseSlot,
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_in_logs', transferData, userId)

   alert('Incoming barrel transfer created successfully!')
   navigate('/transfer-in-bond/tib-in-log')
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
    <form onSubmit={handleSubmit} className="space-y-6">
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

      {/* Received From Customs */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Received From Customs
       </label>
       <select
        name="receivedFromCustoms"
        value={formData.receivedFromCustoms}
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

      {/* Contract Storage Information */}
      <div className="bg-raised border border-border rounded-button p-4">
       <p className="text-sm text-txt-muted">
        Only select 'Contract Storage (Don't)' if you are going to return the FULL Barrels in the future. Contract storage barrels cannot be dumped or bottled. If you are receiving a partial barrel and bottling, select 'Purchased' and input the cost as zero.
       </p>
      </div>

      {/* Reason for Transfer */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2 flex items-center gap-2">
        Reason for Transfer
        <svg className="w-4 h-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
       </label>
       <select
        name="reasonForTransfer"
        value={formData.reasonForTransfer}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        <option value="">Optional</option>
        <option value="Purchase">Purchase</option>
        <option value="Contract Storage">Contract Storage</option>
        <option value="Transfer">Transfer</option>
        <option value="Other">Other</option>
       </select>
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
         placeholder="Optional"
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
         placeholder="Optional"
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
         placeholder="Optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
     </div>

     {/* Multiple Barrels/Tankers Information */}
     <div className="pt-6 section-divider">
      <div className="bg-raised border border-border rounded-button p-4 mb-6">
       <p className="text-sm text-txt-muted">
        If you are receiving Multiple Totes, Barrels, or Tankers in One Delivery, enter in the Total $ Costs for just this one receipt. Example, enter in the $ Spirits Cost + $ Shipping Cost per tote.
       </p>
      </div>
      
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
         placeholder="Optional"
         className="w-full px-4 py-3 input-dark"
        />
       </div>
      </div>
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
       placeholder="Optional"
       className="w-full px-4 py-3 input-dark"
      />
     </div>

     {/* Internal Spirit Type */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Internal Spirit Type
      </label>
      <select
       name="internalSpiritType"
       value={formData.internalSpiritType}
       onChange={handleInputChange}
       disabled={loadingSpiritTypes}
       className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
      >
       <option value="">
        {loadingSpiritTypes ? 'Loading...' : internalSpiritTypes.length === 0 ? 'No spirit types found' : 'Choose Type...'}
       </option>
       {internalSpiritTypes.map((spiritType) => (
        <option key={spiritType.id} value={spiritType.id}>
         {spiritType.internalSpiritType || spiritType.name || 'Unnamed Spirit Type'}
        </option>
       ))}
      </select>
     </div>

     {/* PO or LAA (per BBL) */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       PO or LAA (per BBL)
      </label>
      <div className="flex gap-2 items-center">
       <input
        type="number"
        name="poOrLAA"
        value={formData.poOrLAA}
        onChange={handleInputChange}
        step="0.01"
        min="0"
        disabled={!formData.poOrLAAEnabled}
        className="flex-1 px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       />
       <label className="relative inline-flex items-center cursor-pointer">
        <input
         type="checkbox"
         checked={formData.poOrLAAEnabled}
         onChange={() => handleToggle('poOrLAAEnabled')}
         className="sr-only peer"
        />
        <div className="w-11 h-6 bg-raised peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-accent-gold"></div>
       </label>
      </div>
     </div>

     {/* Proof Information */}
     <div>
      <p className="text-sm text-txt-muted mb-2">
       Enter true proof to one decimal place. Additional decimals will be rounded to the nearest tenth.
      </p>
      
      {/* PF or ABV (per BBL) */}
      <label className="block text-txt-secondary font-semibold mb-2">
       PF or ABV (per BBL)
      </label>
      <div className="flex gap-2 items-center">
       <input
        type="number"
        name="pfOrABV"
        value={formData.pfOrABV}
        onChange={handleInputChange}
        step="0.1"
        min="0"
        disabled={!formData.pfOrABVEnabled}
        className="flex-1 px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       />
       <label className="relative inline-flex items-center cursor-pointer">
        <input
         type="checkbox"
         checked={formData.pfOrABVEnabled}
         onChange={() => handleToggle('pfOrABVEnabled')}
         className="sr-only peer"
        />
        <div className="w-11 h-6 bg-raised peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-accent-gold"></div>
       </label>
      </div>
     </div>

     {/* Target Account, Original DSP, Spirits Owner */}
     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
        Original DSP
       </label>
       <select
        name="originalDSP"
        value={formData.originalDSP}
        onChange={handleInputChange}
        disabled={loadingDsps}
        className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingDsps ? 'Loading...' : dsps.length === 0 ? 'No DSPs found' : 'Select Original DSP'}
        </option>
        {dsps.map((dsp) => (
         <option key={dsp.id} value={dsp.id}>
          {dsp.name || 'Unnamed DSP'}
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

     {/* Empty Barrel Stock, New Used, Start Barrel #, Barrel Qty */}
     <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
        {emptyBarrelStock.map((stock) => (
         <option key={stock} value={stock}>
          {stock}
         </option>
        ))}
       </select>
      </div>
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        New Used
       </label>
       <select
        name="newUsed"
        value={formData.newUsed}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        {newUsedOptions.map((option) => (
         <option key={option} value={option}>
          {option}
         </option>
        ))}
       </select>
      </div>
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
        className="w-full px-4 py-3 input-dark"
       />
      </div>
     </div>

     {/* Tare Wt */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Tare Wt
      </label>
      <div className="flex gap-2 items-center">
       <input
        type="number"
        name="tareWt"
        value={formData.tareWt}
        onChange={handleInputChange}
        step="0.01"
        min="0"
        className="flex-1 px-4 py-3 input-dark"
       />
       <div className="flex border border-border rounded-button overflow-hidden">
        <button
         type="button"
         onClick={() => handleUnitToggle('tareWtUnit', 'Lbs')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.tareWtUnit === 'Lbs'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         Lbs
        </button>
        <button
         type="button"
         onClick={() => handleUnitToggle('tareWtUnit', 'Kg')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.tareWtUnit === 'Kg'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         Kg
        </button>
       </div>
      </div>
     </div>

     {/* Coop/Gauge Size */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Coop/Gauge Size
      </label>
      <div className="flex gap-2 items-center">
       <input
        type="number"
        name="coopGaugeSize"
        value={formData.coopGaugeSize}
        onChange={handleInputChange}
        step="0.01"
        min="0"
        className="flex-1 px-4 py-3 input-dark"
       />
       <div className="flex border border-border rounded-button overflow-hidden">
        <button
         type="button"
         onClick={() => handleUnitToggle('coopGaugeSizeUnit', 'Gal')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.coopGaugeSizeUnit === 'Gal'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         Gal
        </button>
        <button
         type="button"
         onClick={() => handleUnitToggle('coopGaugeSizeUnit', 'L')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.coopGaugeSizeUnit === 'L'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         L
        </button>
       </div>
      </div>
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
       placeholder="Optional"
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
       rows={4}
       className="w-full px-4 py-3 input-dark resize-y"
      />
     </div>

     {/* Anticipated Use */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Anticipated Use
      </label>
      <select
       name="anticipatedUse"
       value={formData.anticipatedUse}
       onChange={handleInputChange}
       className="w-full px-4 py-3 input-dark"
      >
       <option value="">Optional</option>
       {anticipatedUseOptions.map((option) => (
        <option key={option} value={option}>
         {option}
        </option>
       ))}
      </select>
     </div>

     {/* Original Fill Date */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Original Fill Date
      </label>
      <div className="relative">
       <input
        type="text"
        name="originalFillDate"
        value={formData.originalFillDate}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
       <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
       </svg>
      </div>
     </div>

     {/* Spirit Age */}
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
        placeholder="Optional"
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
        placeholder="Optional"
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
        placeholder="Optional"
        className="w-full px-4 py-3 input-dark"
       />
      </div>
     </div>

     {/* Assign Rackhouse Slot */}
     <div>
      <label className="flex items-center gap-3 cursor-pointer">
       <input
        type="checkbox"
        name="assignRackhouseSlot"
        checked={formData.assignRackhouseSlot}
        onChange={handleInputChange}
        className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
       />
       <span className="text-txt-secondary font-medium">Assign Rackhouse Slot</span>
      </label>
     </div>

     {/* Action Buttons */}
     <div className="flex justify-start gap-4 pt-6 section-divider">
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

export default NewBarrelTIBIn
