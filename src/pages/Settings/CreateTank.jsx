import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function CreateTank() {
 const navigate = useNavigate()
 const location = useLocation()
 const editData = location.state?.edit
 const userId = useUserId()
 
 const [formData, setFormData] = useState({
 name: '',
 serialNumber: '',
 capacity: '1.00',
 capacityUnit: 'gallons', // 'gallons' or 'liters'
 tareWeight: '',
 tareWeightUnit: 'pounds', // 'pounds' or 'kilograms'
 tankOwner: '',
 sortOrder: '1'
 })

 const [tankOwners, setTankOwners] = useState([])
 const [loadingOwners, setLoadingOwners] = useState(false)

 // Load tank owners from database
 useEffect(() => {
 if (userId) {
 loadTankOwners()
 }
 }, [userId])

 const loadTankOwners = async () => {
 if (!userId) return
 try {
 setLoadingOwners(true)
 // Try to load from 'owners' or 'tank_owners' table
 const owners = await dynamoDBService.scanTable('owners', userId).catch(() => [])
 if (owners.length === 0) {
 // Fallback: try other possible table names
 const altOwners = await dynamoDBService.scanTable('tank_owners', userId).catch(() => [])
 setTankOwners(altOwners.map(o => o.name || o.ownerName || '').filter(Boolean))
 } else {
 setTankOwners(owners.map(o => o.name || o.ownerName || '').filter(Boolean))
 }
 } catch (err) {
 console.error('Error loading tank owners:', err)
 setTankOwners([])
 } finally {
 setLoadingOwners(false)
 }
 }

 // Load edit data if available
 useEffect(() => {
 if (editData) {
 setFormData({
 name: editData.name || '',
 serialNumber: editData.serialNumber || '',
 capacity: editData.capacity?.toString() || '1.00',
 capacityUnit: editData.capacityUnit || 'gallons',
 tareWeight: editData.tareWeight?.toString() || '',
 tareWeightUnit: editData.tareWeightUnit || 'pounds',
 tankOwner: editData.tankOwner || '',
 sortOrder: editData.sortOrder?.toString() || '1'
 })
 }
 }, [editData])

 const handleInputChange = (e) => {
 const { name, value } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: value
 }))
 }

 const handleUnitToggle = (field, value) => {
 setFormData(prev => ({
 ...prev,
 [field]: value
 }))
 }

 const handleSubmit = async (e) => {
 e.preventDefault()
 try {
 // Convert capacity and tare weight to numbers
 const capacityValue = formData.capacity ? parseFloat(formData.capacity) : null
 const tareWeightValue = formData.tareWeight ? parseFloat(formData.tareWeight) : null

 const tankData = {
 id: editData?.id || crypto.randomUUID(),
 name: formData.name,
 serialNumber: formData.serialNumber || '',
 capacity: capacityValue,
 capacityUnit: formData.capacityUnit,
 tareWeight: tareWeightValue,
 tareWeightUnit: formData.tareWeightUnit,
 tankOwner: formData.tankOwner || '',
 sortOrder: Number(formData.sortOrder) || 1,
 updatedAt: new Date().toISOString(),
 }
 
 if (!editData) {
 tankData.createdAt = new Date().toISOString()
 }
 
 if (!userId) {
 alert('You must be signed in to save tanks.')
 return
 }
 await dynamoDBService.putItem('tanks', tankData, userId)
 
 // Navigate back to tanks list
 navigate('/settings/tanks')
 } catch (error) {
 console.error('Error saving tank:', error)
 alert(`Failed to save tank: ${error.message}`)
 }
 }

 const handleCancel = () => {
 navigate('/settings/tanks')
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <h1 className="text-title text-txt-primary">
 {editData ? 'Edit Tank' : 'Create Tank'}
 </h1>
 </div>

 {/* Form Container */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative p-8">
 <form onSubmit={handleSubmit} className="space-y-8">
 {/* Form Fields */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <div>
 <label htmlFor="name" className="block text-txt-primary font-semibold mb-3">
 Tank Name <span className="text-red-400">*</span>
 </label>
 <input
 type="text"
 id="name"
 name="name"
 value={formData.name}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter tank name"
 />
 </div>

 <div>
 <label htmlFor="serialNumber" className="block text-txt-primary font-semibold mb-3">
 Serial #, TTB/DSP Registered #
 </label>
 <input
 type="text"
 id="serialNumber"
 name="serialNumber"
 value={formData.serialNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Optional"
 />
 </div>

 <div>
 <label htmlFor="capacity" className="block text-txt-primary font-semibold mb-3">
 Capacity Volume
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 id="capacity"
 name="capacity"
 value={formData.capacity}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="1.00"
 />
 <div className="flex bg-base border border-border rounded-card overflow-hidden">
 <button
 type="button"
 onClick={() => handleUnitToggle('capacityUnit', 'gallons')}
 className={`px-4 py-3 font-medium transition-colors duration-150 ${
 formData.capacityUnit === 'gallons'
 ? 'bg-green-500 text-txt-primary'
 : 'text-txt-secondary hover:bg-raised'
 }`}
 >
 Gallons
 </button>
 <button
 type="button"
 onClick={() => handleUnitToggle('capacityUnit', 'liters')}
 className={`px-4 py-3 font-medium transition-colors duration-150 ${
 formData.capacityUnit === 'liters'
 ? 'bg-green-500 text-txt-primary'
 : 'text-txt-secondary hover:bg-raised'
 }`}
 >
 Liters
 </button>
 </div>
 </div>
 </div>

 <div>
 <label htmlFor="tareWeight" className="block text-txt-primary font-semibold mb-3">
 Tare Weight
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 id="tareWeight"
 name="tareWeight"
 value={formData.tareWeight}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="0.00"
 />
 <div className="flex bg-base border border-border rounded-card overflow-hidden">
 <button
 type="button"
 onClick={() => handleUnitToggle('tareWeightUnit', 'pounds')}
 className={`px-4 py-3 font-medium transition-colors duration-150 ${
 formData.tareWeightUnit === 'pounds'
 ? 'bg-green-500 text-txt-primary'
 : 'text-txt-secondary hover:bg-raised'
 }`}
 >
 Pounds
 </button>
 <button
 type="button"
 onClick={() => handleUnitToggle('tareWeightUnit', 'kilograms')}
 className={`px-4 py-3 font-medium transition-colors duration-150 ${
 formData.tareWeightUnit === 'kilograms'
 ? 'bg-green-500 text-txt-primary'
 : 'text-txt-secondary hover:bg-raised'
 }`}
 >
 Kilograms
 </button>
 </div>
 </div>
 </div>

 <div>
 <label htmlFor="tankOwner" className="block text-txt-primary font-semibold mb-3">
 Tank Owner
 </label>
 <select
 id="tankOwner"
 name="tankOwner"
 value={formData.tankOwner}
 onChange={handleInputChange}
 disabled={loadingOwners}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
 >
 <option value="">Select...</option>
 {tankOwners.map((owner, index) => (
 <option key={index} value={owner}>
 {owner}
 </option>
 ))}
 </select>
 </div>

 <div>
 <label htmlFor="sortOrder" className="block text-txt-primary font-semibold mb-3">
 Sort Order
 </label>
 <input
 type="number"
 id="sortOrder"
 name="sortOrder"
 value={formData.sortOrder}
 onChange={handleInputChange}
 min="1"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="1"
 />
 </div>
 </div>

 {/* Action Buttons */}
 <div className="mt-8 flex justify-end gap-4 pt-6 border-t border-border-subtle">
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-gray-700 text-txt-secondary rounded-card transition-colors duration-150 font-medium "
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Submit
 </button>
 </div>
 </form>
 </div>

 {/* Footer Status Messages */}
 <div className="mt-8 pt-6 border-t border-border flex flex-wrap gap-6 text-sm px-6 pb-6 bg-raised">
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 <span className="text-txt-muted">Locked due to incomplete prerequisites.</span>
 </div>
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-accent-gold flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 <span className="text-txt-muted">Open for editing and not populated.</span>
 </div>
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-accent-gold flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span className="text-txt-muted">Open for editing but populated.</span>
 </div>
 </div>
 </div>
 </div>
 )
}

export default CreateTank


