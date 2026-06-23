import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewBatchingRunStep3() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 // Get data from previous steps
 const step1Data = location.state?.step1Data
 const step2Data = location.state?.step2Data
 const step1FormData = step1Data?.formData || {}

 // Early return if no previous step data
 if (!step1Data || !step2Data) {
  return (
   <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div className="form-container p-8 text-center">
     <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
     <p className="text-txt-muted mb-6">Please complete the previous steps first.</p>
     <button
      onClick={() => navigate('/processing/new-batching-run')}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
     >
      Go to Step 1
     </button>
    </div>
   </div>
  )
 }

 const [tankSpirits, setTankSpirits] = useState([])
 const [loadingTankSpirits, setLoadingTankSpirits] = useState(false)
 const [amountsToUse, setAmountsToUse] = useState({})
 const [submitting, setSubmitting] = useState(false)

 // Derive valid incoming spirits from the recipe selected in step 1
 const validIncomingSpirits = step1FormData.recipe || '—'

 // Load tank data to show available spirits for blending
 useEffect(() => {
  if (userId) {
   loadTankSpirits()
  }
 }, [userId])

 const loadTankSpirits = async () => {
  if (!userId) {
   setLoadingTankSpirits(false)
   setTankSpirits([])
   return
  }
  try {
   setLoadingTankSpirits(true)
   // Load tanks that have spirit contents for blending
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   // Filter tanks that have contents (volume > 0)
   const tanksWithContents = items.filter(tank => {
    const vol = parseFloat(tank.currentVolume || tank.volume || 0)
    return vol > 0
   })
   tanksWithContents.sort((a, b) => (a.name || a.tankName || '').localeCompare(b.name || b.tankName || ''))
   setTankSpirits(tanksWithContents)
  } catch (err) {
   console.error('Error loading tank spirits:', err)
   setTankSpirits([])
  } finally {
   setLoadingTankSpirits(false)
  }
 }

 const handleAmountChange = (tankId, value) => {
  setAmountsToUse(prev => ({
   ...prev,
   [tankId]: value
  }))
 }

 const handleNext = async () => {
  if (!userId) {
   alert('You must be signed in to save a batching run.')
   return
  }

  setSubmitting(true)

  try {
   // Build consumed spirits list from user selections
   const consumedSpirits = tankSpirits
    .filter(tank => {
     const amount = parseFloat(amountsToUse[tank.id] || 0)
     return amount > 0
    })
    .map(tank => ({
     tankId: tank.id,
     tankName: tank.name || tank.tankName || '',
     spiritType: tank.spiritType || tank.contents || '',
     amountUsed: parseFloat(amountsToUse[tank.id] || 0),
     unit: 'PG' // Proof Gallons
    }))

   // Save the batching run record with all accumulated step data
   const batchingRunData = {
    id: crypto.randomUUID(),
    // Step 1 data
    timestamp: step1FormData.timestamp || new Date().toISOString(),
    recipe: step1FormData.recipe || '',
    destinationAccount: step1FormData.destinationAccount || '',
    desiredUnits: step1FormData.desiredUnits || 'By Volume',
    finishedBatchSize: parseFloat(step1FormData.finishedBatchSize || 0),
    finishedBatchSizeUnit: step1FormData.finishedBatchSizeUnit || 'Gallons',
    batchNumber: step1FormData.batchNumber || '',
    internalRunName: step1FormData.internalRunName || '',
    lotName: step1FormData.lotName || '',
    batchNotes: step1FormData.batchNotes || '',
    // Step 2 data
    destTank: step2Data.destinationTank || '',
    // Step 3 data
    consumedSpirits,
    // Metadata
    internalSpiritType: step1FormData.recipe || '',
    status: 'active',
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
   }

   await dynamoDBService.putItem('batching_runs', batchingRunData, userId)

   alert('Batching run saved successfully!')
   navigate('/processing/batching-run-log')
  } catch (err) {
   console.error('Error saving batching run:', err)
   alert(`Failed to save batching run: ${err.message}`)
  } finally {
   setSubmitting(false)
  }
 }

 const handleCancel = () => {
  navigate('/processing/batching-run-log')
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8 text-center">
    <h1 className="page-header-title mb-2">
     Batching Run: Step 3 of 5
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8">
    {/* Summary Fields */}
    <div className="space-y-4 mb-8">
     <div className="grid grid-cols-[200px_1fr] items-center gap-4">
      <label className="text-txt-secondary font-semibold">Timestamp</label>
      <span className="text-txt-primary">{step1FormData.timestamp || '—'}</span>
     </div>
     <div className="grid grid-cols-[200px_1fr] items-center gap-4">
      <label className="text-txt-secondary font-semibold">Valid Incoming Spirits</label>
      <span className="text-txt-primary">{validIncomingSpirits}</span>
     </div>
     <div className="grid grid-cols-[200px_1fr] items-center gap-4">
      <label className="text-txt-secondary font-semibold">Destination Account</label>
      <span className="text-txt-primary">{step1FormData.destinationAccount || '—'}</span>
     </div>
    </div>

    {/* Consumed / Blended Spirits Section */}
    <div>
     <h2 className="text-heading text-txt-secondary mb-4">Consumed / Blended Spirits</h2>

     <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-border-subtle">
       <thead className="bg-raised">
        <tr>
         <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
          Tank Details
         </th>
         <th className="px-4 py-3 text-right text-xs font-medium text-txt-secondary uppercase tracking-wider">
          Amount To Use
         </th>
        </tr>
       </thead>
       <tbody className="bg-raised divide-y divide-border-subtle">
        {loadingTankSpirits ? (
         <tr>
          <td colSpan="2" className="px-4 py-8 text-center text-txt-muted">
           Loading available spirits...
          </td>
         </tr>
        ) : tankSpirits.length === 0 ? (
         <tr>
          <td colSpan="2" className="px-4 py-8 text-center text-txt-muted">
           No tanks with spirit contents available for blending.
          </td>
         </tr>
        ) : (
         tankSpirits.map((tank) => {
          const tankName = tank.name || tank.tankName || 'Unnamed Tank'
          const spiritType = tank.spiritType || tank.contents || ''
          const currentVol = parseFloat(tank.currentVolume || tank.volume || 0)
          const proof = tank.proof || tank.currentProof || ''

          return (
           <tr key={tank.id} className="hover:bg-base/30 transition-colors">
            <td className="px-4 py-3 text-sm text-txt-primary">
             <div className="font-medium">{tankName}</div>
             <div className="text-txt-muted text-xs">
              {spiritType}{spiritType && currentVol ? ' — ' : ''}{currentVol ? `${currentVol.toFixed(2)} gal` : ''}{proof ? ` @ ${proof} proof` : ''}
             </div>
            </td>
            <td className="px-4 py-3 text-right">
             <input
              type="number"
              value={amountsToUse[tank.id] || ''}
              onChange={(e) => handleAmountChange(tank.id, e.target.value)}
              placeholder="0.00"
              step="0.01"
              min="0"
              className="w-32 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-right focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
             />
            </td>
           </tr>
          )
         })
        )}
       </tbody>
      </table>
     </div>
    </div>

    {/* Action Buttons */}
    <div className="flex justify-start gap-4 pt-8 mt-8 section-divider">
     <button
      type="button"
      onClick={handleNext}
      disabled={submitting}
      className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
     >
      {submitting ? 'Saving...' : 'Next'}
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

export default NewBatchingRunStep3
