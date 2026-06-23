import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

// Tank image IDs from the screenshot (19 images total)
const TANK_IMAGE_IDS = ['01', '02', '03', '04', '05', '06', '08', '09', '10', '11', '13', '14', '15', '16', '17', '18', '19', '21', '22']

function CreateFermenter() {
 const navigate = useNavigate()
 const location = useLocation()
 const editData = location.state?.edit
 const userId = useUserId()
 
 const [formData, setFormData] = useState({
 name: '',
 serialNumber: '',
 capacity: '',
 capacityUnit: 'gallons', // 'gallons' or 'liters'
 tareWeight: '',
 tareWeightUnit: 'pounds', // 'pounds' or 'kilograms'
 sortOrder: '1',
 tankImageID: ''
 })

 // Tank image pagination
 const [currentImagePage, setCurrentImagePage] = useState(1)
 const [imagesPerPage, setImagesPerPage] = useState(25)
 const [selectedImageId, setSelectedImageId] = useState('')

 // Load edit data if available
 useEffect(() => {
 if (editData) {
 setFormData({
 name: editData.name || '',
 serialNumber: editData.serialNumber || '',
 capacity: editData.capacity?.toString() || '',
 capacityUnit: editData.capacityUnit || 'gallons',
 tareWeight: editData.tareWeight?.toString() || '',
 tareWeightUnit: editData.tareWeightUnit || 'pounds',
 sortOrder: editData.sortOrder?.toString() || '1',
 tankImageID: editData.tankImageID || ''
 })
 setSelectedImageId(editData.tankImageID || '')
 }
 }, [editData])

 // Update tankImageID when image is selected
 useEffect(() => {
 setFormData(prev => ({
 ...prev,
 tankImageID: selectedImageId
 }))
 }, [selectedImageId])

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

 const handleImageSelect = (imageId) => {
 setSelectedImageId(imageId)
 }

 // Calculate pagination for tank images
 const totalImagePages = Math.ceil(TANK_IMAGE_IDS.length / imagesPerPage)
 const startImageIndex = (currentImagePage - 1) * imagesPerPage
 const endImageIndex = startImageIndex + imagesPerPage
 const currentImages = TANK_IMAGE_IDS.slice(startImageIndex, endImageIndex)

 const handleImagePageChange = (page) => {
 if (page >= 1 && page <= totalImagePages) {
 setCurrentImagePage(page)
 }
 }

 const handleSubmit = async (e) => {
 e.preventDefault()
 try {
 // Convert capacity and tare weight to numbers
 const capacityValue = formData.capacity ? parseFloat(formData.capacity) : null
 const tareWeightValue = formData.tareWeight ? parseFloat(formData.tareWeight) : null

 const fermenterData = {
 id: editData?.id || crypto.randomUUID(),
 name: formData.name,
 serialNumber: formData.serialNumber || '',
 capacity: capacityValue,
 capacityUnit: formData.capacityUnit,
 tareWeight: tareWeightValue,
 tareWeightUnit: formData.tareWeightUnit,
 sortOrder: Number(formData.sortOrder) || 1,
 tankImageID: formData.tankImageID || '',
 updatedAt: new Date().toISOString(),
 }
 
 if (!editData) {
 fermenterData.createdAt = new Date().toISOString()
 }
 
 if (!userId) {
 alert('You must be signed in to save fermenters.')
 return
 }
 await dynamoDBService.putItem('fermenters', fermenterData, userId)
 
 // Navigate back to fermenters list
 navigate('/settings/fermenters')
 } catch (error) {
 console.error('Error saving fermenter:', error)
 alert(`Failed to save fermenter: ${error.message}`)
 }
 }

 const handleCancel = () => {
 navigate('/settings/fermenters')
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
 {editData ? 'Edit Fermenter' : 'Create Fermenter'}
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
 Fermenter Name <span className="text-red-400">*</span>
 </label>
 <input
 type="text"
 id="name"
 name="name"
 value={formData.name}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter fermenter name"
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
 Capacity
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
 placeholder="0.00"
 />
 <div className="flex bg-base border border-border rounded-card overflow-hidden">
 <button
 type="button"
 onClick={() => handleUnitToggle('capacityUnit', 'gallons')}
 className={`px-4 py-3 font-medium transition-colors duration-150 ${
 formData.capacityUnit === 'gallons'
 ? 'bg-accent-gold text-txt-inverse'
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
 ? 'bg-accent-gold text-txt-inverse'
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
 ? 'bg-accent-gold text-txt-inverse'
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
 ? 'bg-accent-gold text-txt-inverse'
 : 'text-txt-secondary hover:bg-raised'
 }`}
 >
 Kilograms
 </button>
 </div>
 </div>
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

 <div>
 <label htmlFor="tankImageID" className="block text-txt-primary font-semibold mb-3">
 TankImageID
 </label>
 <input
 type="text"
 id="tankImageID"
 name="tankImageID"
 value={formData.tankImageID}
 onChange={handleInputChange}
 readOnly
 className="w-full px-4 py-3 bg-raised border border-border rounded-card text-txt-muted cursor-not-allowed"
 placeholder="Select from grid below"
 />
 </div>
 </div>

 {/* Tank Image Selection Grid */}
 <div className="mt-8 pt-6 border-t border-border-subtle">
 <h2 className="text-heading text-txt-primary mb-6">Select Tank Image</h2>
 <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-4 mb-6">
 {currentImages.map((imageId) => (
 <button
 key={imageId}
 type="button"
 onClick={() => handleImageSelect(imageId)}
 className={`relative aspect-square p-2 rounded-button border-2 transition-colors duration-150 ${
 selectedImageId === imageId
 ? 'border-accent-gold/50 bg-raised '
 : 'border-border bg-base hover:border-border-hover hover:bg-raised'
 }`}
 >
 {/* Placeholder for tank image - replace with actual image component */}
 <div className="w-full h-full flex items-center justify-center bg-surface rounded">
 <span className="text-xs text-txt-muted font-mono">{imageId}</span>
 </div>
 {selectedImageId === imageId && (
 <div className="absolute top-1 right-1 w-4 h-4 bg-accent-gold rounded-full flex items-center justify-center">
 <svg className="w-3 h-3 text-txt-inverse" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
 </svg>
 </div>
 )}
 </button>
 ))}
 </div>

 {/* Image Grid Pagination */}
 <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border border-border rounded-button">
 <div className="flex items-center space-x-2 mb-2 sm:mb-0">
 <button
 type="button"
 onClick={() => handleImagePageChange(1)}
 disabled={currentImagePage === 1}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 ««
 </button>
 <button
 type="button"
 onClick={() => handleImagePageChange(currentImagePage - 1)}
 disabled={currentImagePage === 1}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 «
 </button>
 <span className="text-txt-secondary">
 Page{' '}
 <input
 type="number"
 value={currentImagePage}
 onChange={(e) => handleImagePageChange(Number(e.target.value))}
 min="1"
 max={totalImagePages}
 className="w-12 text-center bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />{' '}
 of {totalImagePages || 1}
 </span>
 <button
 type="button"
 onClick={() => handleImagePageChange(currentImagePage + 1)}
 disabled={currentImagePage === totalImagePages}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 »
 </button>
 <button
 type="button"
 onClick={() => handleImagePageChange(totalImagePages)}
 disabled={currentImagePage === totalImagePages}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 »»
 </button>
 </div>

 <div className="flex items-center space-x-2 text-txt-secondary mb-2 sm:mb-0">
 <span>Items per page:</span>
 <select
 value={imagesPerPage}
 onChange={(e) => {
 setImagesPerPage(Number(e.target.value))
 setCurrentImagePage(1)
 }}
 className="bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 >
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 </div>

 <div className="text-txt-secondary mb-2 sm:mb-0">
 {startImageIndex + 1}-{Math.min(endImageIndex, TANK_IMAGE_IDS.length)} of {TANK_IMAGE_IDS.length} items
 </div>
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
 className="px-6 py-3 btn-primary rounded-card transition-colors duration-150 font-semibold "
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

export default CreateFermenter



