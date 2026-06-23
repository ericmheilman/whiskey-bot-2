import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function CreateVendor() {
 const navigate = useNavigate()
 const location = useLocation()
 const editData = location.state?.edit
 const userId = useUserId()
 
 const [formData, setFormData] = useState({
 vendorName: '',
 quickbooksVendorName: '',
 emailAddress: '',
 salesRepName: '',
 address1: '',
 address2: '',
 city: '',
 state: '',
 zip: '',
 country: '',
 phone: '',
 fax: '',
 notes: '',
 creditLimit: '',
 salesTaxRate: '',
 sortOrder: '1'
 })

 // Load edit data if available
 useEffect(() => {
 if (editData) {
 setFormData({
 vendorName: editData.name || editData.vendorName || '',
 quickbooksVendorName: editData.quickbooksVendorName || '',
 emailAddress: editData.email || editData.emailAddress || '',
 salesRepName: editData.salesRepName || '',
 address1: editData.address1 || '',
 address2: editData.address2 || '',
 city: editData.city || '',
 state: editData.state || editData.stateRegion || '',
 zip: editData.zip || editData.zipCode || '',
 country: editData.country || '',
 phone: editData.phone || '',
 fax: editData.fax || '',
 notes: editData.notes || editData.note || '',
 creditLimit: editData.creditLimit?.toString() || '',
 salesTaxRate: editData.salesTaxRate?.toString() || editData.defaultTaxRate?.toString() || '',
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

 const handleSubmit = async (e) => {
 e.preventDefault()
 try {
 const vendorData = {
 id: editData?.id || crypto.randomUUID(),
 name: formData.vendorName,
 quickbooksVendorName: formData.quickbooksVendorName || '',
 email: formData.emailAddress || '',
 emailAddress: formData.emailAddress || '',
 salesRepName: formData.salesRepName || '',
 address1: formData.address1 || '',
 address2: formData.address2 || '',
 city: formData.city || '',
 state: formData.state || '',
 zip: formData.zip || '',
 country: formData.country || '',
 phone: formData.phone || '',
 fax: formData.fax || '',
 notes: formData.notes || '',
 creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : null,
 salesTaxRate: formData.salesTaxRate ? parseFloat(formData.salesTaxRate) : null,
 defaultTaxRate: formData.salesTaxRate ? parseFloat(formData.salesTaxRate) : null,
 sortOrder: Number(formData.sortOrder) || 1,
 updatedAt: new Date().toISOString(),
 }
 
 if (!editData) {
 vendorData.createdAt = new Date().toISOString()
 }
 
 if (!userId) {
 alert('You must be signed in to save vendors.')
 return
 }
 await dynamoDBService.putItem('vendors', vendorData, userId)
 
 // Navigate back to vendors list
 navigate('/settings/vendors')
 } catch (error) {
 console.error('Error saving vendor:', error)
 alert(`Failed to save vendor: ${error.message}`)
 }
 }

 const handleCancel = () => {
 navigate('/settings/vendors')
 }

 // Show loading state if userId is not yet available
 if (!userId) {
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 {editData ? 'Edit Vendor' : 'Create Vendor'}
 </h1>
 </div>
 <div className="form-container p-8 text-center text-txt-secondary">
 Loading user data... Please wait.
 </div>
 </div>
 )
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
 <div className="flex items-center justify-between">
 <h1 className="text-title text-txt-primary">
 {editData ? 'Edit Vendor' : 'Create Vendor'}
 </h1>
 <Link
 to="/settings/raw-materials"
 className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium flex items-center gap-2"
 >
 Raw Materials Home
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
 </svg>
 </Link>
 </div>
 </div>

 {/* Form Container */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative p-8">
 <form onSubmit={handleSubmit} className="space-y-8">
 {/* Form Fields */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <div>
 <label htmlFor="vendorName" className="block text-txt-primary font-semibold mb-3">
 Vendor Name <span className="text-red-400">*</span>
 </label>
 <input
 type="text"
 id="vendorName"
 name="vendorName"
 value={formData.vendorName}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter vendor name"
 />
 </div>

 <div>
 <label htmlFor="quickbooksVendorName" className="block text-txt-primary font-semibold mb-3">
 Quickbooks Vendor Name
 </label>
 <input
 type="text"
 id="quickbooksVendorName"
 name="quickbooksVendorName"
 value={formData.quickbooksVendorName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter QuickBooks vendor name"
 />
 </div>

 <div>
 <label htmlFor="emailAddress" className="block text-txt-primary font-semibold mb-3">
 Email Address
 </label>
 <input
 type="email"
 id="emailAddress"
 name="emailAddress"
 value={formData.emailAddress}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter email address"
 />
 </div>

 <div>
 <label htmlFor="salesRepName" className="block text-txt-primary font-semibold mb-3">
 Sales Rep Name
 </label>
 <input
 type="text"
 id="salesRepName"
 name="salesRepName"
 value={formData.salesRepName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter sales rep name"
 />
 </div>

 <div>
 <label htmlFor="address1" className="block text-txt-primary font-semibold mb-3">
 Address 1
 </label>
 <input
 type="text"
 id="address1"
 name="address1"
 value={formData.address1}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter address line 1"
 />
 </div>

 <div>
 <label htmlFor="address2" className="block text-txt-primary font-semibold mb-3">
 Address 2
 </label>
 <input
 type="text"
 id="address2"
 name="address2"
 value={formData.address2}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter address line 2"
 />
 </div>

 <div>
 <label htmlFor="city" className="block text-txt-primary font-semibold mb-3">
 City
 </label>
 <input
 type="text"
 id="city"
 name="city"
 value={formData.city}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter city"
 />
 </div>

 <div>
 <label htmlFor="state" className="block text-txt-primary font-semibold mb-3">
 State
 </label>
 <input
 type="text"
 id="state"
 name="state"
 value={formData.state}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter state"
 />
 </div>

 <div>
 <label htmlFor="zip" className="block text-txt-primary font-semibold mb-3">
 Zip
 </label>
 <input
 type="text"
 id="zip"
 name="zip"
 value={formData.zip}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter zip code"
 />
 </div>

 <div>
 <label htmlFor="country" className="block text-txt-primary font-semibold mb-3">
 Country
 </label>
 <input
 type="text"
 id="country"
 name="country"
 value={formData.country}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter country"
 />
 </div>

 <div>
 <label htmlFor="phone" className="block text-txt-primary font-semibold mb-3">
 Phone
 </label>
 <input
 type="tel"
 id="phone"
 name="phone"
 value={formData.phone}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter phone number"
 />
 </div>

 <div>
 <label htmlFor="fax" className="block text-txt-primary font-semibold mb-3">
 Fax
 </label>
 <input
 type="tel"
 id="fax"
 name="fax"
 value={formData.fax}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter fax number"
 />
 </div>

 <div>
 <label htmlFor="creditLimit" className="block text-txt-primary font-semibold mb-3">
 Credit Limit ($)
 </label>
 <input
 type="number"
 id="creditLimit"
 name="creditLimit"
 value={formData.creditLimit}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="0.00"
 />
 </div>

 <div>
 <label htmlFor="salesTaxRate" className="block text-txt-primary font-semibold mb-3">
 Sales Tax Rate
 </label>
 <input
 type="number"
 id="salesTaxRate"
 name="salesTaxRate"
 value={formData.salesTaxRate}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 max="100"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="0.00"
 />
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

 {/* Notes */}
 <div>
 <label htmlFor="notes" className="block text-txt-primary font-semibold mb-3">
 Notes
 </label>
 <textarea
 id="notes"
 name="notes"
 value={formData.notes}
 onChange={handleInputChange}
 rows="6"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 resize-y"
 placeholder="Enter notes"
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

export default CreateVendor

