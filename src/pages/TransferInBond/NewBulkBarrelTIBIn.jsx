import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewBulkBarrelTIBIn() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)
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
  sendingDSP: '',
  spiritsReceivedFromCustomsCustody: false,
  receivedFromCustoms: false,
  refNumber: '',
  poNumber: '',
  startTIBInNumber: '1',
  description: '',
  reason: '',
  assignRackhouseSlots: false
 })

 const [barrelRecords, setBarrelRecords] = useState([])

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadDsps()
   loadInternalSpiritTypes()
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

 const handleAddNewRecord = () => {
  if (barrelRecords.length >= 100) {
   alert('Receiving more than 100 barrels is not supported.')
   return
  }

  const newRecord = {
   id: crypto.randomUUID(),
   barrelNumber: '',
   barrelId: '',
   spiritType: '',
   originalPG: '',
   entryPG: '',
   cooperage: '',
   originalWG: '',
   emptyBarrelStatus: '',
   lastFillDate: '',
   totalAgeOfSpiritMonths: '',
   caskAgeMonths: '',
   agePerGallonDay: '',
   itemBlend: '',
   barrelGoods: '',
   tareLbs: '',
   location: '',
   internalLotName: '',
   notes: '',
   originalDSP: '',
   owner: '',
   totalSpiritsCost: ''
  }
  setBarrelRecords([...barrelRecords, newRecord])
 }

 const handleRecordChange = (id, field, value) => {
  setBarrelRecords(prev => prev.map(record => {
   if (record.id === id) {
    return { ...record, [field]: value }
   }
   return record
  }))
 }

 const handleDeleteRecord = (id) => {
  setBarrelRecords(prev => prev.filter(record => record.id !== id))
 }

 // Calculate totals
 const totalBarrelCount = barrelRecords.length
 const totalPGs = barrelRecords.reduce((sum, record) => {
  const pg = parseFloat(record.entryPG || record.originalPG || 0)
  return sum + pg
 }, 0)

 const formatNumber = (num, decimals = 2) => {
  if (num === '' || num === null || num === undefined) return ''
  return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 const handleNext = async () => {
  if (!userId) {
   alert('You must be signed in to create bulk barrel receipts.')
   return
  }

  if (barrelRecords.length === 0) {
   alert('Please add at least one barrel record.')
   return
  }

  if (barrelRecords.length > 100) {
   alert('Receiving more than 100 barrels is not supported.')
   return
  }

  try {
   const bulkReceiptData = {
    id: crypto.randomUUID(),
    type: 'Bulk Barrel TIB In',
    timestamp: formData.timestamp,
    sendingDSP: formData.sendingDSP,
    spiritsReceivedFromCustomsCustody: formData.spiritsReceivedFromCustomsCustody,
    receivedFromCustoms: formData.receivedFromCustoms,
    refNumber: formData.refNumber || '',
    poNumber: formData.poNumber || '',
    startTIBInNumber: formData.startTIBInNumber,
    description: formData.description || '',
    reason: formData.reason || '',
    assignRackhouseSlots: formData.assignRackhouseSlots,
    barrelRecords: barrelRecords.map(record => ({
     ...record,
     originalPG: parseFloat(record.originalPG || 0),
     entryPG: parseFloat(record.entryPG || 0),
     cooperage: parseFloat(record.cooperage || 0),
     originalWG: parseFloat(record.originalWG || 0),
     totalAgeOfSpiritMonths: parseFloat(record.totalAgeOfSpiritMonths || 0),
     caskAgeMonths: parseFloat(record.caskAgeMonths || 0),
     agePerGallonDay: parseFloat(record.agePerGallonDay || 0),
     tareLbs: parseFloat(record.tareLbs || 0),
     totalSpiritsCost: parseFloat(record.totalSpiritsCost || 0)
    })),
    totalBarrelCount,
    totalPGs,
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_in_logs', bulkReceiptData, userId)

   alert('Bulk barrel receipt created successfully!')
   navigate('/transfer-in-bond/tib-in-log')
  } catch (err) {
   console.error('Error creating bulk barrel receipt:', err)
   alert(`Failed to create bulk barrel receipt: ${err.message}`)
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
     Bulk Barrel Receipt (TIB-IN)
    </h1>
    <button className="mt-2 px-4 py-2 bg-raised border border-border rounded-button text-txt-secondary hover:bg-base/30 transition-colors text-sm font-medium">
     Help
    </button>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    {/* General Information Section */}
    <div className="space-y-6">
     <h2 className="text-heading text-txt-secondary mb-4">General Information</h2>
     
     {/* Instructional Text */}
     <p className="text-sm text-txt-muted">
      Don't forget to change the Transfer Date if the receipt date is in the past.
     </p>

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

     {/* Sending DSP */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Sending DSP
      </label>
      <select
       name="sendingDSP"
       value={formData.sendingDSP}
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
       <span className="text-txt-secondary font-medium">Received From Customs</span>
      </label>
     </div>

     {/* Ref. Number, PO #, Start TIB In Number */}
     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
        PO #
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
        Start TIB In Number
       </label>
       <input
        type="text"
        name="startTIBInNumber"
        value={formData.startTIBInNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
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
       placeholder="optional"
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
       <span className="text-txt-secondary font-medium">Assign Rackhouse Slots</span>
      </label>
     </div>
    </div>

    {/* Barrel Records Section */}
    <div className="pt-6 section-divider">
     <div className="flex items-center justify-between mb-4">
      <h2 className="text-heading text-txt-secondary">Barrel Records</h2>
      <button
       type="button"
       onClick={handleAddNewRecord}
       disabled={barrelRecords.length >= 100}
       className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold flex items-center gap-2 disabled:bg-base/30 disabled:text-txt-muted disabled:cursor-not-allowed"
      >
       <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
       </svg>
       Add new record
      </button>
     </div>

     {/* Barrel Records Table */}
     <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-border-subtle">
       <thead className="bg-raised">
        <tr>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Cmd</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Barrel Number</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Barrel ID</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Spirit Type</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Original PG</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Entry PG</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Cooperage</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Original WG</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Empty Barrel Status</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Last Fill Date</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Total Age of Spirit (M)</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Cask Age (M)</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Age Per Gallon Day</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Item/Blend</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Barrel Goods</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Tare Lbs</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Location</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Internal Lot Name</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Notes</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Original DSP</th>
         <th className="px-2 py-2 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Owner</th>
         <th className="px-2 py-2 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider">Total Spirits Cost</th>
        </tr>
       </thead>
       <tbody className="bg-base divide-y divide-border-subtle">
        {barrelRecords.length === 0 ? (
         <tr>
          <td colSpan={22} className="px-4 py-8 text-center text-txt-muted">
           No barrel records added. Click "+ Add new record" to add a barrel.
          </td>
         </tr>
        ) : (
         barrelRecords.map((record) => (
          <tr key={record.id} className="hover:bg-raised/30">
           <td className="px-2 py-2 whitespace-nowrap">
            <button
             type="button"
             onClick={() => handleDeleteRecord(record.id)}
             className="text-red-400 hover:text-red-300 text-xs font-medium"
             title="Delete"
            >
             X
            </button>
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.barrelNumber}
             onChange={(e) => handleRecordChange(record.id, 'barrelNumber', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.barrelId}
             onChange={(e) => handleRecordChange(record.id, 'barrelId', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <select
             value={record.spiritType}
             onChange={(e) => handleRecordChange(record.id, 'spiritType', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            >
             <option value="">Select...</option>
             {internalSpiritTypes.map((st) => (
              <option key={st.id} value={st.id}>
               {st.internalSpiritType || st.name || 'Unnamed'}
              </option>
             ))}
            </select>
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.originalPG}
             onChange={(e) => handleRecordChange(record.id, 'originalPG', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.entryPG}
             onChange={(e) => handleRecordChange(record.id, 'entryPG', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.cooperage}
             onChange={(e) => handleRecordChange(record.id, 'cooperage', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.originalWG}
             onChange={(e) => handleRecordChange(record.id, 'originalWG', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.emptyBarrelStatus}
             onChange={(e) => handleRecordChange(record.id, 'emptyBarrelStatus', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.lastFillDate}
             onChange={(e) => handleRecordChange(record.id, 'lastFillDate', e.target.value)}
             placeholder="MM/DD/YYYY"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.totalAgeOfSpiritMonths}
             onChange={(e) => handleRecordChange(record.id, 'totalAgeOfSpiritMonths', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.caskAgeMonths}
             onChange={(e) => handleRecordChange(record.id, 'caskAgeMonths', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.agePerGallonDay}
             onChange={(e) => handleRecordChange(record.id, 'agePerGallonDay', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.itemBlend}
             onChange={(e) => handleRecordChange(record.id, 'itemBlend', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.barrelGoods}
             onChange={(e) => handleRecordChange(record.id, 'barrelGoods', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.tareLbs}
             onChange={(e) => handleRecordChange(record.id, 'tareLbs', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.location}
             onChange={(e) => handleRecordChange(record.id, 'location', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.internalLotName}
             onChange={(e) => handleRecordChange(record.id, 'internalLotName', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <input
             type="text"
             value={record.notes}
             onChange={(e) => handleRecordChange(record.id, 'notes', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            />
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <select
             value={record.originalDSP}
             onChange={(e) => handleRecordChange(record.id, 'originalDSP', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            >
             <option value="">Select...</option>
             {dsps.map((dsp) => (
              <option key={dsp.id} value={dsp.id}>
               {dsp.name || 'Unnamed DSP'}
              </option>
             ))}
            </select>
           </td>
           <td className="px-2 py-2 whitespace-nowrap">
            <select
             value={record.owner}
             onChange={(e) => handleRecordChange(record.id, 'owner', e.target.value)}
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary focus:outline-none focus:border-accent-gold/50"
            >
             <option value="">Select...</option>
             {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>
               {owner.name || 'Unnamed Owner'}
              </option>
             ))}
            </select>
           </td>
           <td className="px-2 py-2 whitespace-nowrap text-right">
            <input
             type="number"
             value={record.totalSpiritsCost}
             onChange={(e) => handleRecordChange(record.id, 'totalSpiritsCost', e.target.value)}
             step="0.01"
             className="w-full px-2 py-1 bg-raised border border-border rounded text-[11px] text-txt-primary text-right focus:outline-none focus:border-accent-gold/50"
            />
           </td>
          </tr>
         ))
        )}
       </tbody>
      </table>
     </div>
    </div>

    {/* Summary Section */}
    <div className="pt-6 section-divider space-y-4">
     <p className="text-sm text-txt-muted">
      Receiving more than 100 barrels is not supported.
     </p>
     
     <div className="flex items-center gap-6">
      <div>
       <span className="text-txt-secondary font-semibold">Total Barrel Count: </span>
       <span className="text-txt-primary font-bold">{totalBarrelCount}</span>
      </div>
      <div>
       <span className="text-txt-secondary font-semibold">Total PGs: </span>
       <span className="text-txt-primary font-bold">{formatNumber(totalPGs, 2)}</span>
      </div>
     </div>

     <p className="text-sm text-red-400 font-medium">
      Please ensure the entries above are correct prior to clicking next. Navigating back is not supported.
     </p>

     {/* Navigation Buttons */}
     <div className="flex justify-start gap-4 pt-4">
      <button
       type="button"
       onClick={handleNext}
       className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold"
      >
       Next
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

export default NewBulkBarrelTIBIn
