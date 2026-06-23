import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function CreateProductLine() {
 const navigate = useNavigate()
 const [formData, setFormData] = useState({
 name: '',
 sortOrder: '1'
 })

 const handleInputChange = (e) => {
 const { name, value } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: value
 }))
 }

 const handleSubmit = async (e) => {
 e.preventDefault()
 try {
 // Example: Save to DynamoDB
 // Uncomment and configure when ready:
 /*
 import dynamoDBService from '../../services/dynamodb'
 
 const productLineData = {
 id: crypto.randomUUID(), // Generate unique ID
 ...formData,
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString(),
 }
 
 await dynamoDBService.putItem(
 import.meta.env.VITE_TABLE_PRODUCT_LINES || 'product-lines',
 productLineData
 )
 */
 
 console.log('Form submitted:', formData)
 navigate('/settings/product-lines')
 } catch (error) {
 console.error('Error saving product line:', error)
 alert('Failed to save product line. Please try again.')
 }
 }

 const handleCancel = () => {
 navigate('/settings/product-lines')
 }

 return (
 <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <h1 className="text-title text-txt-primary">
 Create Product Line
 </h1>
 </div>

 {/* Form Container */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative p-8">
 <form onSubmit={handleSubmit} className="space-y-6">
 {/* Name Field */}
 <div>
 <label htmlFor="name" className="block text-txt-primary font-semibold mb-3">
 Name <span className="text-red-400">*</span>
 </label>
 <input
 type="text"
 id="name"
 name="name"
 value={formData.name}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter product line name"
 />
 </div>

 {/* SortOrder Field */}
 <div>
 <label htmlFor="sortOrder" className="block text-txt-primary font-semibold mb-3">
 SortOrder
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
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold "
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

export default CreateProductLine





