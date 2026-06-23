import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewBottlingRunStep4() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const { user: authUser } = useAuth()

 // Get data from previous steps
 const step1Data = location.state?.step1Data
 const step2Data = location.state?.step2Data
 const step3Data = location.state?.step3Data
 const step1FormData = step1Data?.formData || {}
 const step3FormData = step3Data?.formData || {}

 // Early return if no step1Data
 if (!step1Data) {
  return (
   <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div className="form-container p-8 text-center">
     <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
     <p className="text-txt-muted mb-6">Please complete Steps 1, 2, and 3 first before proceeding to Step 4.</p>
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

 const [formData, setFormData] = useState({
  confirmAmountLoss: step3FormData?.amountLoss || '0.00',
  confirmAmountLossUnit: step3FormData?.amountLossUnit || 'PG',
  laborHours: ''
 })

 const handleInputChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: value
  }))
 }

 const handleUnitToggle = (unit) => {
  setFormData(prev => ({
   ...prev,
   confirmAmountLossUnit: unit
  }))
 }

 const handleSubmit = async (e) => {
  e.preventDefault()

  if (!userId) {
   alert('You must be signed in to create bottling runs.')
   return
  }

  try {
   // Combine all data from all steps
   const bottlingRunData = {
    id: crypto.randomUUID(),
    // Step 1 data
    timestamp: step1FormData.timestamp || new Date().toISOString(),
    internalSpiritType: step1FormData.internalSpiritType || '',
    internalSpiritTypeName: step1FormData.internalSpiritTypeName || '',
    lotName: step1FormData.lotName || '',
    bottlingNumber: step1FormData.bottlingNumber || '',
    bottlingLine: step1FormData.bottlingLine || '',
    notes: step1FormData.notes || '',
    sourceTank: step1FormData.sourceTank || '',
    // Step 2 data
    consumedRawMaterials: step2Data?.consumableMaterials || [],
    // Step 3 data
    startingAmountInTank: parseFloat(step3FormData?.startingAmountInTank || 0),
    startingAmountInTankUnit: step3FormData?.startingAmountInTankUnit || 'PG',
    amountBottled: parseFloat(step3FormData?.amountBottled || 0),
    amountBottledUnit: step3FormData?.amountBottledUnit || 'PG',
    volumeBottled: parseFloat(step3FormData?.volumeBottled || 0),
    volumeBottledUnit: step3FormData?.volumeBottledUnit || 'Gallons',
    netProcessingFinishedAccountIncrease: parseFloat(step3FormData?.netProcessingFinishedAccountIncrease || 0),
    netProcessingFinishedAccountIncreaseUnit: step3FormData?.netProcessingFinishedAccountIncreaseUnit || 'PG',
    amountLeftInTank: parseFloat(step3FormData?.amountLeftInTank || 0),
    amountLeftInTankUnit: step3FormData?.amountLeftInTankUnit || 'PG',
    amountLoss: parseFloat(step3FormData?.amountLoss || 0),
    amountLossUnit: step3FormData?.amountLossUnit || 'PG',
    // Step 4 data
    confirmAmountLoss: parseFloat(formData.confirmAmountLoss || 0),
    confirmAmountLossUnit: formData.confirmAmountLossUnit,
    laborHours: parseFloat(formData.laborHours || 0),
    // Calculated fields
    totalValue: 0, // Can be calculated later
    user: authUser?.email || authUser?.name || userId || '',
    userEmail: authUser?.email || '',
    createdAt: new Date().toISOString()
   }

   console.log('Saving bottling run:', bottlingRunData)

   // Save to database
   await dynamoDBService.putItem('bottling_runs', bottlingRunData, userId)

   alert('Bottling run submitted successfully!')
   navigate('/processing/bottling-run-log')
  } catch (err) {
   console.error('Error submitting bottling run:', err)
   alert(`Failed to submit bottling run: ${err.message}`)
  }
 }

 const handleCancel = () => {
  navigate('/processing/bottling-run-log')
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Bottling Run: Step 4 of 4
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
     {/* Confirm Amount Loss */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Confirm Amount Loss
      </label>
      <div className="flex gap-2 items-center">
       <input
        type="number"
        name="confirmAmountLoss"
        value={formData.confirmAmountLoss}
        onChange={handleInputChange}
        step="0.01"
        min="0"
        className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
       />
       <div className="flex border border-border rounded-button overflow-hidden">
        <button
         type="button"
         onClick={() => handleUnitToggle('PG')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.confirmAmountLossUnit === 'PG'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         PG
        </button>
        <button
         type="button"
         onClick={() => handleUnitToggle('AA')}
         className={`px-4 py-3 transition-colors font-medium ${
          formData.confirmAmountLossUnit === 'AA'
           ? 'bg-accent-gold text-txt-inverse'
           : 'bg-raised text-txt-secondary hover:bg-base/30'
         }`}
        >
         AA
        </button>
       </div>
      </div>
     </div>

     {/* Labor Hours */}
     <div>
      <label className="block text-txt-secondary font-semibold mb-2">
       Labor Hours
      </label>
      <input
       type="number"
       name="laborHours"
       value={formData.laborHours}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="w-full px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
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

export default NewBottlingRunStep4

