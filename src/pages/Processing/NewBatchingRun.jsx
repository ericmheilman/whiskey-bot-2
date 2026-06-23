import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewBatchingRun() {
 const navigate = useNavigate()
 const userId = useUserId()

 // State for dropdowns
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [accounts, setAccounts] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(false)
 const [loadingAccounts, setLoadingAccounts] = useState(false)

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
 recipe: '',
 destinationAccount: '',
 desiredUnits: 'By Volume', // 'By Volume' or 'By Amount'
 finishedBatchSize: '0.00',
 finishedBatchSizeUnit: 'Gallons',
 finishedBatchSizeEnabled: false, // Toggle switch state
 batchNumber: '70',
 internalRunName: '',
 lotName: '',
 batchNotes: ''
 })

 const [errors, setErrors] = useState({})

 // Load internal spirit types and accounts from DynamoDB
 useEffect(() => {
 if (userId) {
 loadInternalSpiritTypes()
 loadAccounts()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadInternalSpiritTypes()
 loadAccounts()
 } else {
 setLoadingSpiritTypes(false)
 setLoadingAccounts(false)
 console.warn('No userId available, cannot load internal spirit types and accounts')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadInternalSpiritTypes = async () => {
 if (!userId) {
 console.warn('[loadInternalSpiritTypes] Cannot load: userId is missing')
 setLoadingSpiritTypes(false)
 setInternalSpiritTypes([])
 return
 }
 try {
 setLoadingSpiritTypes(true)
 const items = await dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => [])
 // Sort by sortOrder, then by name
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
 console.warn('[loadAccounts] Cannot load: userId is missing')
 setLoadingAccounts(false)
 setAccounts([])
 return
 }
 try {
 setLoadingAccounts(true)
 const items = await dynamoDBService.scanTable('accounts', userId).catch(() => [])
 // Sort by name
 items.sort((a, b) => (a.name || a.accountName || '').localeCompare(b.name || b.accountName || ''))
 setAccounts(items)
 
 // Set default destination account if "ProcessingBulk" exists
 const processingBulk = items.find(a => 
 (a.name || a.accountName || '').toLowerCase() === 'processingbulk'
 )
 if (processingBulk) {
 setFormData(prev => ({
 ...prev,
 destinationAccount: processingBulk.name || processingBulk.accountName || ''
 }))
 }
 } catch (err) {
 console.error('Error loading accounts:', err)
 setAccounts([])
 } finally {
 setLoadingAccounts(false)
 }
 }

 const handleInputChange = (e) => {
 const { name, value, type, checked } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: type === 'checkbox' ? checked : value
 }))
 
 // Clear error for this field when user starts typing
 if (errors[name]) {
 setErrors(prev => {
 const newErrors = { ...prev }
 delete newErrors[name]
 return newErrors
 })
 }
 }

 const handleToggleChange = (field) => {
 setFormData(prev => ({
 ...prev,
 [field]: !prev[field]
 }))
 }

 const validateForm = () => {
 const newErrors = {}
 
 if (!formData.recipe) {
 newErrors.recipe = 'Recipe is required'
 }
 
 if (!formData.destinationAccount) {
 newErrors.destinationAccount = 'Destination Account is required'
 }
 
 if (!formData.batchNumber || formData.batchNumber.trim() === '') {
 newErrors.batchNumber = 'Batch Number is required'
 }
 
 setErrors(newErrors)
 const isValid = Object.keys(newErrors).length === 0
 
 // Scroll to first error if validation failed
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

 const handleNext = (e) => {
 e.preventDefault()
 
 // Validate form before proceeding
 if (!validateForm()) {
 return
 }
 
 // Navigate to Step 2 with form data
 navigate('/processing/new-batching-run/step-2', {
 state: {
 step1Data: {
 formData
 }
 }
 })
 }

 const handleCancel = () => {
 navigate(-1) // Go back to previous page
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Batching Run: Step 1 of 5
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 {/* Informational Text */}
 <div className="mb-8 space-y-4">
 <p className="text-txt-secondary">
 This tool is for combining ingredients and spirits together to make a new Internal Spirit Type via a Recipe (Recipes are created and managed in Setup). Example: Combining Neutral Spirits with Apple Juice to make Apple Pie Moonshine Spirit.
 </p>
 <p className="text-txt-secondary">
 This tool is NOT used to Combine Identical Spirits into a single tank (Use the Tank Move Function) or to Cut down the Proof of a Single Spirit (Use the Tank Cut tool to estimate water needed and the Update link to confirm the current proof).
 </p>
 </div>

 <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
 {/* Left Column */}
 <div className="space-y-6">
 {/* Timestamp */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Timestamp
 </label>
 <input
 type="text"
 name="timestamp"
 value={formData.timestamp}
 readOnly
 className="w-full px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 </div>

 {/* Recipe */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Recipe <span className="text-red-500">*</span>
 </label>
 <select
 name="recipe"
 value={formData.recipe}
 onChange={handleInputChange}
 className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.recipe
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
 >
 <option value="">Select Recipe...</option>
 {loadingSpiritTypes ? (
 <option value="" disabled>Loading recipes...</option>
 ) : (
 internalSpiritTypes.map((spiritType) => (
 <option key={spiritType.id || spiritType.internalSpiritType} value={spiritType.internalSpiritType || spiritType.id}>
 {spiritType.internalSpiritType || spiritType.id}
 </option>
 ))
 )}
 </select>
 {errors.recipe && (
 <p className="mt-1 text-sm text-red-500">{errors.recipe}</p>
 )}
 </div>

 {/* Destination Account */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Destination Account <span className="text-red-500">*</span>
 </label>
 <select
 name="destinationAccount"
 value={formData.destinationAccount}
 onChange={handleInputChange}
 className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.destinationAccount
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
        >
          <option value="">Select Account...</option>
          <option value="default">default</option>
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
 {errors.destinationAccount && (
 <p className="mt-1 text-sm text-red-500">{errors.destinationAccount}</p>
 )}
 </div>

 {/* Desired Units */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Desired Units
 </label>
 <div className="flex gap-4">
 <label className="flex items-center gap-2 cursor-pointer">
 <input
 type="radio"
 name="desiredUnits"
 value="By Volume"
 checked={formData.desiredUnits === 'By Volume'}
 onChange={handleInputChange}
 className="w-4 h-4 text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary">By Volume</span>
 </label>
 <label className="flex items-center gap-2 cursor-pointer">
 <input
 type="radio"
 name="desiredUnits"
 value="By Amount"
 checked={formData.desiredUnits === 'By Amount'}
 onChange={handleInputChange}
 className="w-4 h-4 text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary">By Amount</span>
 </label>
 </div>
 </div>
 </div>

 {/* Right Column */}
 <div className="space-y-6">
 {/* Finished Batch Size (Volume) */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Finished Batch Size (Volume)
 </label>
 <div className="flex gap-2 items-center">
 <input
 type="number"
 name="finishedBatchSize"
 value={formData.finishedBatchSize}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 disabled={!formData.finishedBatchSizeEnabled}
 className={`flex-1 px-4 py-3 border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 formData.finishedBatchSizeEnabled
 ? 'bg-raised border-border focus:border-accent-gold focus:ring-accent-gold/20'
 : 'bg-base/30 border-border cursor-not-allowed'
 }`}
 />
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, finishedBatchSizeUnit: 'Gallons' }))}
 className={`px-4 py-3 border border-border rounded-button transition-colors font-medium whitespace-nowrap ${
 formData.finishedBatchSizeUnit === 'Gallons'
 ? 'bg-accent-gold text-txt-inverse border-accent-gold'
 : 'bg-raised text-txt-secondary hover:bg-base/30'
 }`}
 >
 Gallons
 </button>
 {/* Toggle Switch */}
 <label className="flex items-center cursor-pointer ml-2">
 <div className="relative">
 <input
 type="checkbox"
 checked={formData.finishedBatchSizeEnabled}
 onChange={() => handleToggleChange('finishedBatchSizeEnabled')}
 className="sr-only"
 />
 <div className={`block w-14 h-8 rounded-full transition-colors ${
 formData.finishedBatchSizeEnabled ? 'bg-accent-gold' : 'bg-raised'
 }`}>
 <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform shadow-sm ${
 formData.finishedBatchSizeEnabled ? 'transform translate-x-6' : ''
 }`}></div>
 </div>
 </div>
 </label>
 </div>
 </div>

 {/* Batch Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Batch Number <span className="text-red-500">*</span>
 </label>
 <input
 type="text"
 name="batchNumber"
 value={formData.batchNumber}
 onChange={handleInputChange}
 className={`w-full px-4 py-3 bg-raised border rounded-button text-txt-primary focus:outline-none focus:ring-2 ${
 errors.batchNumber
 ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
 : 'border-border focus:border-accent-gold focus:ring-accent-gold/20'
 }`}
 />
 {errors.batchNumber && (
 <p className="mt-1 text-sm text-red-500">{errors.batchNumber}</p>
 )}
 </div>

 {/* Internal Run Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Internal Run Name
 </label>
 <input
 type="text"
 name="internalRunName"
 value={formData.internalRunName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Lot Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Lot Name
 </label>
 <input
 type="text"
 name="lotName"
 value={formData.lotName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>
 </div>
 </div>

 {/* Batch Notes */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Batch Notes
 </label>
 <textarea
 name="batchNotes"
 value={formData.batchNotes}
 onChange={handleInputChange}
 rows={4}
 className="w-full px-4 py-3 input-dark resize-y"
 placeholder="Enter batch notes..."
 />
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
 type="button"
 onClick={handleNext}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Next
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

export default NewBatchingRun
