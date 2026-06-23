import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewTankToteTIBOut() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 const [dsps, setDsps] = useState([])
 const [loadingDsps, setLoadingDsps] = useState(false)
 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [selectedTanks, setSelectedTanks] = useState(new Set())

 const [formData, setFormData] = useState({
  timestamp: new Date().toLocaleString('en-US', { 
   month: 'numeric', 
   day: 'numeric', 
   year: 'numeric', 
   hour: 'numeric', 
   minute: '2-digit',
   hour12: true 
  }),
  typeOfTransfer: 'Transfer In Bond',
  dspShippingLocation: '',
  conveyance: 'Motor',
  reasonForTransfer: '',
  refNumber: '',
  tibOutNumber: '2',
  description: ''
 })

 // Load data from DynamoDB
 useEffect(() => {
  if (userId) {
   loadDsps()
   loadTanks()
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

 const loadTanks = async () => {
  if (!userId) {
   setLoadingTanks(false)
   return
  }
  try {
   setLoadingTanks(true)
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   // Sort by sortOrder, then by name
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

 const handleInputChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: value
  }))
 }

 const handleTankSelect = (tankId) => {
  setSelectedTanks(prev => {
   const newSet = new Set(prev)
   if (newSet.has(tankId)) {
    newSet.delete(tankId)
   } else {
    newSet.add(tankId)
   }
   return newSet
  })
 }

 const handleTankCostChange = (tankId, field, value) => {
  setTanks(prev => prev.map(tank => {
   if (tank.id === tankId) {
    return {
     ...tank,
     [field]: value
    }
   }
   return tank
  }))
 }

 const getTankDisplayString = (tank) => {
  const name = tank.name || 'Unnamed Tank'
  const spiritType = tank.internalSpiritType || tank.spiritType || 'Unknown'
  const pg = tank.currentPG || 0
  const pf = tank.currentPF || 0
  const laa = tank.currentLAA || 0
  const abv = tank.currentABV || 0
  const account = tank.account || tank.accountName || 'Unknown'
  
  // Format last transaction date
  let lastTransactionDate = '—'
  if (tank.lastTransactionDate) {
   try {
    const date = new Date(tank.lastTransactionDate)
    if (!isNaN(date.getTime())) {
     lastTransactionDate = date.toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric'
     })
    }
   } catch (err) {
    // Keep default
   }
  } else if (tank.lastDeposit || tank.lastDepositDate) {
   try {
    const date = new Date(tank.lastDeposit || tank.lastDepositDate)
    if (!isNaN(date.getTime())) {
     lastTransactionDate = date.toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric'
     })
    }
   } catch (err) {
    // Keep default
   }
  }

  return `${name}: ${spiritType} (${pg.toFixed(2)} PG @ ${pf.toFixed(1)} PF / ${laa.toFixed(3)} LAA @ ${abv.toFixed(2)} ABV) | ${account} | Last Transaction Date: ${lastTransactionDate}`
 }

 const formatNumber = (num, decimals = 2) => {
  if (num === '' || num === null || num === undefined) return ''
  return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 const handleSubmit = async (e) => {
  e.preventDefault()

  if (!userId) {
   alert('You must be signed in to create outgoing transfers.')
   return
  }

  if (selectedTanks.size === 0) {
   alert('Please select at least one tank/tote to transfer.')
   return
  }

  try {
   const selectedTankData = tanks.filter(tank => selectedTanks.has(tank.id)).map(tank => ({
    tankId: tank.id,
    tankName: tank.name,
    cost: parseFloat(tank.cost || 0),
    shippingCost: parseFloat(tank.shippingCost || 0),
    currentPG: tank.currentPG || 0,
    currentPF: tank.currentPF || 0,
    currentLAA: tank.currentLAA || 0,
    currentABV: tank.currentABV || 0,
    account: tank.account || tank.accountName || '',
    internalSpiritType: tank.internalSpiritType || tank.spiritType || ''
   }))

   const tibOutData = {
    id: crypto.randomUUID(),
    type: 'Tank/Tote TIB Out',
    timestamp: formData.timestamp,
    typeOfTransfer: formData.typeOfTransfer,
    dspShippingLocation: formData.dspShippingLocation,
    conveyance: formData.conveyance,
    reasonForTransfer: formData.reasonForTransfer || '',
    refNumber: formData.refNumber || '',
    tibOutNumber: formData.tibOutNumber,
    description: formData.description || '',
    selectedTanks: selectedTankData,
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('tib_out_logs', tibOutData, userId)

   alert('Outgoing transfer created successfully!')
   navigate('/transfer-in-bond/tib-out-log')
  } catch (err) {
   console.error('Error creating outgoing transfer:', err)
   alert(`Failed to create outgoing transfer: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/transfer-in-bond/tib-out-log')
 }

 return (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Create Outgoing Transfer
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
     {/* Form Fields */}
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* Type of Transfer */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2 flex items-center gap-2">
        Type of Transfer
        <svg className="w-4 h-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
       </label>
       <select
        name="typeOfTransfer"
        value={formData.typeOfTransfer}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        <option value="Transfer In Bond">Transfer In Bond</option>
        <option value="Other">Other</option>
       </select>
      </div>

      {/* DSP/Shipping Location */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        DSP/Shipping Location
       </label>
       <select
        name="dspShippingLocation"
        value={formData.dspShippingLocation}
        onChange={handleInputChange}
        disabled={loadingDsps}
        className="w-full px-4 py-3 input-dark disabled:bg-base/20 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingDsps ? 'Loading...' : dsps.length === 0 ? 'No DSPs found' : 'Select a DSP...'}
        </option>
        {dsps.map((dsp) => (
         <option key={dsp.id} value={dsp.id}>
          {dsp.name || 'Unnamed DSP'}
         </option>
        ))}
       </select>
      </div>

      {/* Conveyance */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        Conveyance
       </label>
       <select
        name="conveyance"
        value={formData.conveyance}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       >
        <option value="Motor">Motor</option>
        <option value="Rail">Rail</option>
        <option value="Ship">Ship</option>
        <option value="Other">Other</option>
       </select>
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
        <option value="">Select Reason...</option>
        <option value="Sale">Sale</option>
        <option value="Transfer">Transfer</option>
        <option value="Contract Storage">Contract Storage</option>
        <option value="Other">Other</option>
       </select>
      </div>

      {/* Ref. Number */}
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

      {/* TIB Out Number */}
      <div>
       <label className="block text-txt-secondary font-semibold mb-2">
        TIB Out Number
       </label>
       <input
        type="text"
        name="tibOutNumber"
        value={formData.tibOutNumber}
        onChange={handleInputChange}
        className="w-full px-4 py-3 input-dark"
       />
      </div>
     </div>

     {/* Description, Seal #, Batch Notes */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Description, Seal #, Batch Notes
      </label>
      <textarea
       name="description"
       value={formData.description}
       onChange={handleInputChange}
       placeholder="Optional"
       rows={3}
       className="w-full px-4 py-3 input-dark resize-y"
      />
     </div>

     {/* Product/Tank Table */}
     <div className="pt-6 section-divider">
      <h2 className="text-heading text-txt-secondary mb-4">Available Tanks/Totes</h2>
      
      <div className="overflow-x-auto">
       <table className="min-w-full divide-y divide-border-subtle">
        <thead className="bg-raised">
         <tr>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Select</th>
          <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Tank</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Cost</th>
          <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">Shipping Cost</th>
         </tr>
        </thead>
        <tbody className="bg-base divide-y divide-border-subtle">
         {loadingTanks ? (
          <tr>
           <td colSpan={4} className="px-4 py-8 text-center text-txt-muted">
            Loading tanks...
           </td>
          </tr>
         ) : tanks.length === 0 ? (
          <tr>
           <td colSpan={4} className="px-4 py-8 text-center text-txt-muted">
            No tanks found.
           </td>
          </tr>
         ) : (
          tanks.map((tank) => (
           <tr key={tank.id} className="hover:bg-raised/30">
            <td className="px-4 py-3 whitespace-nowrap">
             <input
              type="checkbox"
              checked={selectedTanks.has(tank.id)}
              onChange={() => handleTankSelect(tank.id)}
              className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
             />
            </td>
            <td className="px-4 py-3 text-txt-primary text-sm">
             {getTankDisplayString(tank)}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={tank.cost || '0.00'}
              onChange={(e) => handleTankCostChange(tank.id, 'cost', e.target.value)}
              step="0.01"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-right">
             <input
              type="number"
              value={tank.shippingCost || '0.00'}
              onChange={(e) => handleTankCostChange(tank.id, 'shippingCost', e.target.value)}
              step="0.01"
              min="0"
              className="w-24 px-2 py-1 bg-raised border border-border rounded text-txt-primary text-sm text-right focus:outline-none focus:border-accent-gold/50"
             />
            </td>
           </tr>
          ))
         )}
        </tbody>
       </table>
      </div>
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

export default NewTankToteTIBOut
