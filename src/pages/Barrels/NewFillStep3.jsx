import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'

function NewFillStep3() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const { user: authUser } = useAuth()
 
 // Get data from previous steps
 const step1Data = location.state?.step1Data
 const step2Data = location.state?.step2Data
 const step1FormData = step1Data?.formData || {}
 const step2FormData = step2Data?.formData || {}

 console.log('[NewFillStep3] location.state:', location.state)
 console.log('[NewFillStep3] step1Data:', step1Data)
 console.log('[NewFillStep3] step2Data:', step2Data)

 // Get selected tank info
 const [selectedTank, setSelectedTank] = useState(null)
 const [loadingTank, setLoadingTank] = useState(false)

 const [formData, setFormData] = useState(() => ({
 barrelQty: step1FormData?.barrelQty || step2FormData?.barrelQty || '1',
 truePFABV: step2FormData?.truePFABV || '4.0',
 truePFABVUnit: step2FormData?.truePFABVUnit || 'proof',
 startingAmount: step2FormData?.startingAmount || '1401.25',
 startingAmountUnit: step2FormData?.startingAmountUnit || 'PG',
 totalAmountBarrelled: step2FormData?.totalAmountBarrelled || '0.56',
 totalAmountBarrelledUnit: step2FormData?.totalAmountBarrelledUnit || 'PG',
 amountRemaining: step2FormData?.amountRemaining || '1400.69',
 amountRemainingUnit: step2FormData?.amountRemainingUnit || 'PG',
 pgLoss: '0.00',
 pgLossUnit: 'PG',
 laborHours: '',
 assignRackhouseSlots: step1FormData?.assignRackhouseSlots || step2FormData?.assignRackhouseSlots || false
 }))

 // Load selected tank details
 useEffect(() => {
 if (step1FormData?.sourceTank && userId) {
 loadTankDetails(step1FormData.sourceTank)
 }
 }, [step1FormData?.sourceTank, userId])

 const loadTankDetails = async (tankId) => {
 if (!userId || !tankId) return
 try {
 setLoadingTank(true)
 const tank = await dynamoDBService.getItem('tanks', { id: tankId }, userId)
 setSelectedTank(tank)
 } catch (err) {
 console.error('Error loading tank:', err)
 } finally {
 setLoadingTank(false)
 }
 }

 const handleInputChange = (e) => {
 const { name, value, type, checked } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: type === 'checkbox' ? checked : value
 }))
 }

 const handleCancel = () => {
 navigate('/barrels/new-fill')
 }

 const handleSubmit = async (e) => {
 e.preventDefault()
 
 if (!userId) {
 alert('You must be signed in to submit barrel fills.')
 return
 }

 try {
 // Combine all data from all three steps
 const barrelFillData = {
 id: crypto.randomUUID(),
 // Step 1 data
 timestamp: step1FormData?.timestamp || new Date().toISOString(),
 sourceTank: step1FormData?.sourceTank || '',
 sourceTankName: selectedTank?.name || '',
 barrelQty: parseInt(formData.barrelQty) || parseInt(step1FormData?.barrelQty) || 1,
 cooperageSize: parseFloat(step1FormData?.cooperageSize || step2FormData?.cooperageSize || 0),
 cooperageUnit: step1FormData?.cooperageUnit || 'gallons',
 typeOfBarrels: step1FormData?.typeOfBarrels || '',
 startBarrelNumber: step1FormData?.startBarrelNumber || step2FormData?.barrelNumber || '',
 lotIdentificationNo: step1FormData?.lotIdentificationNo || step2FormData?.lotIdentificationNo || '',
 internalLotName: step1FormData?.internalLotName || step2FormData?.internalLotName || '',
 internalSpiritType: step1FormData?.internalSpiritType || '',
 location: step1FormData?.location || step2FormData?.location || '',
 notes: step1FormData?.notes || '',
 assignRackhouseSlots: formData.assignRackhouseSlots,
 // Step 2 data
 barrelRows: step2Data?.barrelRows || [],
 truePFABV: parseFloat(formData.truePFABV || step2FormData?.truePFABV || 0),
 truePFABVUnit: formData.truePFABVUnit || 'proof',
 // Step 3 data
 startingAmount: parseFloat(formData.startingAmount || 0),
 startingAmountUnit: formData.startingAmountUnit || 'PG',
 totalAmountBarrelled: parseFloat(formData.totalAmountBarrelled || 0),
 totalAmountBarrelledUnit: formData.totalAmountBarrelledUnit || 'PG',
 amountRemaining: parseFloat(formData.amountRemaining || 0),
 amountRemainingUnit: formData.amountRemainingUnit || 'PG',
 pgLoss: parseFloat(formData.pgLoss || 0),
 pgLossUnit: formData.pgLossUnit || 'PG',
 laborHours: parseFloat(formData.laborHours || 0),
 // Calculated fields
 fillType: 'Standard',
 totalOPG: parseFloat(formData.totalAmountBarrelled || 0),
 pf: parseFloat(formData.truePFABV || 0),
 tankPCStart: parseFloat(formData.startingAmount || 0),
 tankPCEnd: parseFloat(formData.amountRemaining || 0),
 totalValue: 0, // Can be calculated later
 saveLbs: 0, // Can be calculated later
 user: authUser?.email || authUser?.name || userId || '',
 userEmail: authUser?.email || '',
 createdAt: new Date().toISOString()
 }

 console.log('Saving barrel fill:', barrelFillData)
 
 // Save to database
 await dynamoDBService.putItem('barrel_fill_logs', barrelFillData, userId)
 
 alert('Barrel fill submitted successfully!')
 navigate('/barrels/barrel-fill-log')
 } catch (err) {
 console.error('Error submitting barrel fill:', err)
 alert(`Failed to submit barrel fill: ${err.message}`)
 }
 }

 // Format tank display string
 const getTankDisplayString = () => {
 if (!selectedTank) return 'No tank selected'
 
 const name = selectedTank.name || 'Unnamed Tank'
 const pg = selectedTank.currentPG || 1401.25
 const pf = selectedTank.currentPF || 174.2
 const laa = selectedTank.currentLAA || 2652.163
 const abv = selectedTank.currentABV || 87.10
 const account = selectedTank.account || 'Production'
 
 return `${name}: Bourbon (${pg} PG @ ${pf} PF / ${laa} LAA @ ${abv} ABV) | ${account}`
 }

 // Early return only if we have absolutely no data
 // Allow proceeding with just step2Data if available (user might have navigated directly to step 2)
 if (!step1Data && !step2Data) {
 console.log('[NewFillStep3] No data found, showing fallback')
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="form-container p-8 text-center">
 <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
 <p className="text-txt-muted mb-6">Please complete Steps 1 and 2 first before proceeding to Step 3.</p>
 <button
 onClick={() => navigate('/barrels/new-fill')}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
 >
 Go to Step 1
 </button>
 </div>
 </div>
 )
 }

 // If we have step2Data but no step1Data, we can still proceed (step2Data should have the necessary info)
 // Just log a warning
 if (!step1Data && step2Data) {
 console.warn('[NewFillStep3] Proceeding with only step2Data, step1Data is missing')
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Fill Barrels: Step 3
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form onSubmit={handleSubmit} className="space-y-8">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
 {/* Left Column */}
 <div className="space-y-6">
 {/* Selected Source Tank */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Selected Source Tank
 </label>
 <div className="px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary">
 {loadingTank ? (
 <span className="text-txt-muted">Loading tank details...</span>
 ) : (
 <span>Barrel Tank: {getTankDisplayString()}</span>
 )}
 </div>
 </div>

 {/* Source Spirit Age */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Source Spirit Age
 </label>
 <div className="px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary">
 N/A
 </div>
 </div>

 {/* Barrel Qty */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Barrel Qty
 </label>
 <input
 type="number"
 name="barrelQty"
 value={formData.barrelQty}
 onChange={handleInputChange}
 min="1"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* True PF/ABV */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 True PF/ABV
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="truePFABV"
 value={formData.truePFABV}
 onChange={handleInputChange}
 step="0.1"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, truePFABVUnit: 'proof' }))}
 className={`px-4 py-3 transition-colors ${
 formData.truePFABVUnit === 'proof'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Proof
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, truePFABVUnit: 'abv' }))}
 className={`px-4 py-3 transition-colors ${
 formData.truePFABVUnit === 'abv'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 ABV
 </button>
 </div>
 </div>
 </div>
 </div>

 {/* Right Column */}
 <div className="space-y-6">
 {/* Starting Amount (In Tank) */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting Amount (In Tank)
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="startingAmount"
 value={formData.startingAmount}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, startingAmountUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.startingAmountUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, startingAmountUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.startingAmountUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Total Amount Barrelled */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Total Amount Barrelled
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="totalAmountBarrelled"
 value={formData.totalAmountBarrelled}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, totalAmountBarrelledUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.totalAmountBarrelledUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, totalAmountBarrelledUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.totalAmountBarrelledUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Amount Remaining In Tank */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Amount Remaining In Tank
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="amountRemaining"
 value={formData.amountRemaining}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, amountRemainingUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.amountRemainingUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, amountRemainingUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.amountRemainingUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>
 </div>
 </div>

 {/* Informational Text */}
 <div className="pt-6 section-divider">
 <p className="text-sm text-txt-muted italic">
 The loss shown below will ONLY be recorded for source tanks in the storage account. It is informational only for the production account.
 </p>
 </div>

 {/* PG Loss */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 PG Loss
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="pgLoss"
 value={formData.pgLoss}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, pgLossUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.pgLossUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, pgLossUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.pgLossUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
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
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Assign Rackhouse Slots */}
 <div className="pt-6 section-divider">
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 name="assignRackhouseSlots"
 checked={formData.assignRackhouseSlots}
 onChange={handleInputChange}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Assign Rackhouse Slots</span>
 </label>
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-4 pt-6 section-divider">
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold "
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Submit
 </button>
 </div>
 </form>
 </div>

 {/* Help Button - Bottom Right */}
 <div className="fixed bottom-6 right-6">
 <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center">
 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </button>
 </div>
 </div>
 )
}

export default NewFillStep3

