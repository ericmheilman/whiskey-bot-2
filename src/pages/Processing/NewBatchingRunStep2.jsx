import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewBatchingRunStep2() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()

 // Get data from Step 1
 const step1Data = location.state?.step1Data
 const step1FormData = step1Data?.formData || {}

 // Early return if no step1Data
 if (!step1Data) {
  return (
   <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div className="form-container p-8 text-center">
     <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
     <p className="text-txt-muted mb-6">Please complete Step 1 first before proceeding to Step 2.</p>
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

 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [selectedTank, setSelectedTank] = useState('')

 // Load tanks from DynamoDB
 useEffect(() => {
  if (userId) {
   loadTanks()
  }
 }, [userId])

 const loadTanks = async () => {
  if (!userId) {
   setLoadingTanks(false)
   setTanks([])
   return
  }
  try {
   setLoadingTanks(true)
   const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
   // Sort by name
   items.sort((a, b) => (a.name || a.tankName || '').localeCompare(b.name || b.tankName || ''))
   setTanks(items)
  } catch (err) {
   console.error('Error loading tanks:', err)
   setTanks([])
  } finally {
   setLoadingTanks(false)
  }
 }

 const handleNext = () => {
  // Navigate to Step 3 with all accumulated data
  navigate('/processing/new-batching-run/step-3', {
   state: {
    step1Data,
    step2Data: {
     destinationTank: selectedTank
    }
   }
  })
 }

 const handleCancel = () => {
  navigate('/processing/batching-run-log')
 }

 return (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8 text-center">
    <h1 className="page-header-title mb-2">
     Batching Run: Step 2 of 5
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8">
    <div className="space-y-6">
     {/* Destination Tank */}
     <div className="grid grid-cols-[200px_1fr] items-center gap-4">
      <label className="text-txt-secondary font-semibold">
       Destination Tank
      </label>
      <select
       value={selectedTank}
       onChange={(e) => setSelectedTank(e.target.value)}
       className="w-full max-w-sm px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      >
       <option value="">Select Tank...</option>
       {loadingTanks ? (
        <option value="" disabled>Loading tanks...</option>
       ) : (
        tanks.map((tank) => (
         <option key={tank.id || tank.name || tank.tankName} value={tank.name || tank.tankName || tank.id}>
          {tank.name || tank.tankName || tank.id}
         </option>
        ))
       )}
      </select>
     </div>

     {/* Destination Account (read-only from step 1) */}
     <div className="grid grid-cols-[200px_1fr] items-center gap-4">
      <label className="text-txt-secondary font-semibold">
       Destination Account
      </label>
      <span className="text-txt-primary">
       {step1FormData.destinationAccount || '—'}
      </span>
     </div>
    </div>

    {/* Action Buttons */}
    <div className="flex justify-start gap-4 pt-8 mt-8 section-divider">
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

export default NewBatchingRunStep2
