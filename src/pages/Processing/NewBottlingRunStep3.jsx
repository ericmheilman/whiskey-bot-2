import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

function NewBottlingRunStep3() {
 const navigate = useNavigate()
 const location = useLocation()

 // Get data from previous steps
 const step1Data = location.state?.step1Data
 const step2Data = location.state?.step2Data
 const step1FormData = step1Data?.formData || {}

 // Early return if no step1Data
 if (!step1Data) {
  return (
   <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div className="form-container p-8 text-center">
     <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
     <p className="text-txt-muted mb-6">Please complete Steps 1 and 2 first before proceeding to Step 3.</p>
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
  startingAmountInTank: '32.07',
  startingAmountInTankUnit: 'PG',
  amountBottled: '2.83',
  amountBottledUnit: 'PG',
  volumeBottled: '2.38',
  volumeBottledUnit: 'Gallons',
  netProcessingFinishedAccountIncrease: '2.83',
  netProcessingFinishedAccountIncreaseUnit: 'PG',
  amountLeftInTank: '29.24',
  amountLeftInTankUnit: 'PG',
  amountLoss: '0.00',
  amountLossUnit: 'PG'
 })

 const handleInputChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
   ...prev,
   [name]: value
  }))
 }

 const handleUnitToggle = (field, unit) => {
  setFormData(prev => ({
   ...prev,
   [field]: unit
  }))
 }

 const handleNext = (e) => {
  e.preventDefault()

  // Navigate to Step 4 with form data
  navigate('/processing/new-bottling-run/step-4', {
   state: {
    step1Data: step1Data,
    step2Data: step2Data,
    step3Data: {
     formData
    }
   }
  })
 }

 const handleCancel = () => {
  navigate('/processing/bottling-run-log')
 }

 return (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
   {/* Header Section */}
   <div className="mb-8">
    <h1 className="page-header-title mb-2">
     Bottling Run: Step 3 of 4
    </h1>
   </div>

   {/* Form Container */}
   <div className="form-container p-8 space-y-6">
    {/* Starting Amount in Tank */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Starting Amount in Tank
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="startingAmountInTank"
       value={formData.startingAmountInTank}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('startingAmountInTankUnit', 'PG')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.startingAmountInTankUnit === 'PG'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        PG
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('startingAmountInTankUnit', 'LAA')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.startingAmountInTankUnit === 'LAA'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        LAA
       </button>
      </div>
     </div>
    </div>

    {/* Amount Bottled */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Amount Bottled
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="amountBottled"
       value={formData.amountBottled}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('amountBottledUnit', 'PG')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountBottledUnit === 'PG'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        PG
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('amountBottledUnit', 'LAA')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountBottledUnit === 'LAA'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        LAA
       </button>
      </div>
     </div>
    </div>

    {/* Volume Bottled */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Volume Bottled
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="volumeBottled"
       value={formData.volumeBottled}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('volumeBottledUnit', 'Gallons')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.volumeBottledUnit === 'Gallons'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        Gallons
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('volumeBottledUnit', 'Liters')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.volumeBottledUnit === 'Liters'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        Liters
       </button>
      </div>
     </div>
    </div>

    {/* Net Processing Finished Account Increase */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Net Processing Finished Account Increase
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="netProcessingFinishedAccountIncrease"
       value={formData.netProcessingFinishedAccountIncrease}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('netProcessingFinishedAccountIncreaseUnit', 'PG')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.netProcessingFinishedAccountIncreaseUnit === 'PG'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        PG
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('netProcessingFinishedAccountIncreaseUnit', 'LAA')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.netProcessingFinishedAccountIncreaseUnit === 'LAA'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        LAA
       </button>
      </div>
     </div>
    </div>

    {/* Instructional Text */}
    <div className="pt-4">
     <p className="text-sm text-txt-muted">
      Confirm how many PG are left in the Bottling Tank after the Bottling Run below. If the bottling tank is empty, change the below value to 0.0. The Next Step will confirm Bottling Loss. If you will be doing another bottling run with the remaining spirits left in the tank and you are unsure how many PG are remaining in the bottling tank, leave the Suggested PG below and prepare to show the Total Bottling Loss when the tank is finally empty.
     </p>
    </div>

    {/* Amount Left in Tank */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Amount Left in Tank
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="amountLeftInTank"
       value={formData.amountLeftInTank}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('amountLeftInTankUnit', 'PG')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountLeftInTankUnit === 'PG'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        PG
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('amountLeftInTankUnit', 'LAA')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountLeftInTankUnit === 'LAA'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        LAA
       </button>
      </div>
     </div>
    </div>

    {/* Amount Loss */}
    <div>
     <label className="block text-txt-secondary font-semibold mb-2">
      Amount Loss
     </label>
     <div className="flex gap-2 items-center">
      <input
       type="number"
       name="amountLoss"
       value={formData.amountLoss}
       onChange={handleInputChange}
       step="0.01"
       min="0"
       className="flex-1 px-4 py-3 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
      />
      <div className="flex border border-border rounded-button overflow-hidden">
       <button
        type="button"
        onClick={() => handleUnitToggle('amountLossUnit', 'PG')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountLossUnit === 'PG'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        PG
       </button>
       <button
        type="button"
        onClick={() => handleUnitToggle('amountLossUnit', 'LAA')}
        className={`px-4 py-3 transition-colors font-medium ${
         formData.amountLossUnit === 'LAA'
          ? 'bg-accent-gold text-txt-inverse'
          : 'bg-raised text-txt-secondary hover:bg-base/30'
        }`}
       >
        LAA
       </button>
      </div>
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

export default NewBottlingRunStep3

