import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function CreateRawMaterial() {
 const navigate = useNavigate()
 const location = useLocation()
 const editData = location.state?.edit
 const userId = useUserId()

 const [formData, setFormData] = useState({
 materialClass: 'Packaging',
 name: '',
 quickBooksName: '',
 description: '',
 skuPartNumber: '',
 unitOfMeasure: 'Each',
 ttbMaterialKind: '',
 minQtyReorderPt: '',
 maxQtyStorageCap: '',
 })

 // Load edit data if available
 useEffect(() => {
 if (editData) {
 setFormData({
 materialClass: editData.materialClass || 'Packaging',
 name: editData.name || '',
 quickBooksName: editData.quickBooksName || '',
 description: editData.description || '',
 skuPartNumber: editData.skuPartNumber || '',
 unitOfMeasure: editData.unitOfMeasure || 'Each',
 ttbMaterialKind: editData.ttbMaterialKind || '',
 minQtyReorderPt: editData.minQtyReorderPt?.toString() || '',
 maxQtyStorageCap: editData.maxQtyStorageCap?.toString() || '',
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
 
 if (!userId) {
 alert('You must be signed in to save raw materials.')
 return
 }

 try {
 const rawMaterialData = {
 id: editData?.id || crypto.randomUUID(),
 materialClass: formData.materialClass,
 name: formData.name,
 quickBooksName: formData.quickBooksName || '',
 description: formData.description || '',
 skuPartNumber: formData.skuPartNumber || '',
 unitOfMeasure: formData.unitOfMeasure,
 ttbMaterialKind: formData.ttbMaterialKind || '',
 minQtyReorderPt: formData.minQtyReorderPt ? Number(formData.minQtyReorderPt) : null,
 maxQtyStorageCap: formData.maxQtyStorageCap ? Number(formData.maxQtyStorageCap) : null,
 updatedAt: new Date().toISOString(),
 }
 
 if (!editData) {
 rawMaterialData.createdAt = new Date().toISOString()
 }
 
 await dynamoDBService.putItem('raw_materials', rawMaterialData, userId)
 
 alert('Raw material saved successfully!')
 navigate('/settings/raw-materials')
 } catch (error) {
 console.error('Error saving raw material:', error)
 
 // Provide helpful error messages
 let errorMessage = 'Failed to save raw material'
 
 if (error.message?.includes('Credential')) {
 errorMessage = 'AWS credentials are missing. Please check your .env file and restart the dev server.'
 } else if (error.message?.includes('AccessDenied')) {
 errorMessage = 'Access denied. Please check that your IAM user has DynamoDB permissions.'
 } else if (error.message?.includes('ResourceNotFoundException')) {
 errorMessage = 'DynamoDB table not found. Make sure the table "dev_raw_materials" exists in AWS.'
 } else {
 errorMessage = `Failed to save: ${error.message}`
 }
 
 alert(errorMessage)
 }
 }

 const handleCancel = () => {
 navigate('/settings/raw-materials')
 }

 const materialClassOptions = [
 'Packaging',
 'Blending_Ingredient',
 'Fermentable',
 'Fermentation_Supplement',
 'Barrel',
 'Other'
 ]

 const unitOfMeasureOptions = [
 'Each',
 'Gallons',
 'Liters',
 'Milliliters',
 'FluidOunces',
 'Pounds',
 'DryOunces',
 'Grams',
 'Kilograms',
 'Bushels',
 'Cups'
 ]

 const isFermentable = formData.materialClass === 'Fermentable'
 const showTTBMaterialKind = isFermentable

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <h1 className="text-title text-txt-primary">
 Create Raw Material
 </h1>
 </div>
 <div className="mt-4">
 <Link 
 to="/settings/raw-materials" 
 className="text-accent-gold hover:text-accent-gold transition-colors"
 >
 Raw Materials Home
 </Link>
 </div>
 </div>

 {/* Form Container */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative p-8">
 {/* Instructions */}
 <div className="mb-6 space-y-3 text-sm text-txt-secondary">
 <p>
 If setting up fermentables, confirm the correct TTB Material Kind below to ensure materials are reported correctly.
 </p>
 <p>
 Gin Botanicals are setup as Blending Ingredients.
 </p>
 <p>
 Don't forget to Setup your New and Used Barrel Stocks (Material Class - Barrels). Suggested Syntax: [Barrel Manufacturer] [Barrel Size Cal] [New/Used] [Special Note]
 </p>
 </div>

 <form onSubmit={handleSubmit} className="space-y-6">
 {/* Material Class */}
 <div>
 <label htmlFor="materialClass" className="block text-txt-primary font-semibold mb-3">
 Material Class <span className="text-red-400">*</span>
 <svg className="inline-block ml-2 w-4 h-4 text-accent-blue cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </label>
 <select
 id="materialClass"
 name="materialClass"
 value={formData.materialClass}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 >
 {materialClassOptions.map(option => (
 <option key={option} value={option}>{option}</option>
 ))}
 </select>
 </div>

 {/* Suggested Name Syntax */}
 <div className="text-sm text-txt-muted bg-raised p-3 rounded-button border border-border-subtle">
 <p className="font-semibold text-txt-secondary mb-1">Suggested Name Syntax:</p>
 <p>[Raw Material Name] [Unit of Measure Abbreviation]</p>
 <p className="mt-1">Examples: 'Yeast X (grams)', 'Corn (lb)', 'Enzyme Y (ml)', 'Apple Juice (gal)'</p>
 </div>

 {/* Name */}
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
 placeholder="Enter raw material name"
 />
 </div>

 {/* QuickBooksName */}
 <div>
 <label htmlFor="quickBooksName" className="block text-txt-primary font-semibold mb-3">
 QuickBooksName
 </label>
 <input
 type="text"
 id="quickBooksName"
 name="quickBooksName"
 value={formData.quickBooksName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter QuickBooks name"
 />
 </div>

 {/* Description */}
 <div>
 <label htmlFor="description" className="block text-txt-primary font-semibold mb-3">
 Description
 </label>
 <textarea
 id="description"
 name="description"
 value={formData.description}
 onChange={handleInputChange}
 rows={3}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 resize-none"
 placeholder="Enter description"
 />
 </div>

 {/* SKU / Part# */}
 <div>
 <label htmlFor="skuPartNumber" className="block text-txt-primary font-semibold mb-3">
 SKU / Part#
 </label>
 <input
 type="text"
 id="skuPartNumber"
 name="skuPartNumber"
 value={formData.skuPartNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter SKU or Part Number"
 />
 </div>

 {/* Unit of Measure Instructions */}
 <div className="space-y-2 text-sm text-txt-secondary bg-raised p-4 rounded-button border border-border-subtle">
 <p>
 Select the unit of measure for each raw material for how you plan on using it, not how you buy or receive it. 
 Example: If you buy or receive Citric Acid by the bag or box, but plan on using it one cup at a time, choose a unit of measure of "Cups." 
 When you are doing a receipt later, estimate how many Cups are being received per bag or per delivery for the receipt.
 </p>
 <p>
 For Packaging Materials (Example, Bottles, Labels) + Barrel Types - Choose 'Each' as Unit of Measure.
 </p>
 {isFermentable && (
 <p className="text-accent-gold font-semibold">
 For Fermentable Materials, select the Unit of Measure to ensure the usage is reported on the correct column on the TTB Production Report. 
 To Report in Pounds choose: Pounds, DryOunces, Grams, or Kilograms. 
 To Report in Gallons choose: Gallons, Liters, Milliliters, or FluidOunces. 
 Do Not Choose Each, Bushels, or Cups for Fermentable Materials.
 </p>
 )}
 </div>

 {/* Unit of Measure */}
 <div>
 <label htmlFor="unitOfMeasure" className="block text-txt-primary font-semibold mb-3">
 Unit of Measure <span className="text-red-400">*</span>
 </label>
 <select
 id="unitOfMeasure"
 name="unitOfMeasure"
 value={formData.unitOfMeasure}
 onChange={handleInputChange}
 required
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 >
 {unitOfMeasureOptions.map(option => (
 <option key={option} value={option}>{option}</option>
 ))}
 </select>
 </div>

 {/* TTB Material Kind - Only for Fermentable */}
 {showTTBMaterialKind && (
 <div>
 <label htmlFor="ttbMaterialKind" className="block text-txt-primary font-semibold mb-3">
 Choose a TTB Material Kind ONLY for Fermentable Material type Raw Materials that will be reported on the TTB Production Report.
 </label>
 <label htmlFor="ttbMaterialKind" className="block text-txt-primary font-semibold mb-3">
 TTB Material Kind
 </label>
 <input
 type="text"
 id="ttbMaterialKind"
 name="ttbMaterialKind"
 value={formData.ttbMaterialKind}
 onChange={handleInputChange}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="Enter TTB Material Kind"
 />
 </div>
 )}

 {/* Min.Qty / Reorder Pt. */}
 <div>
 <label htmlFor="minQtyReorderPt" className="block text-txt-primary font-semibold mb-3">
 Min.Qty / Reorder Pt.
 </label>
 <input
 type="number"
 id="minQtyReorderPt"
 name="minQtyReorderPt"
 value={formData.minQtyReorderPt}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="0.00"
 />
 </div>

 {/* Max.Qty / Storage Cap. */}
 <div>
 <label htmlFor="maxQtyStorageCap" className="block text-txt-primary font-semibold mb-3">
 Max.Qty / Storage Cap.
 </label>
 <input
 type="number"
 id="maxQtyStorageCap"
 name="maxQtyStorageCap"
 value={formData.maxQtyStorageCap}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 placeholder="0.00"
 />
 </div>

 {/* Buttons */}
 <div className="flex gap-4 pt-6">
 <button
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold "
 >
 Submit
 </button>
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-base border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-semibold"
 >
 Cancel
 </button>
 </div>
 </form>

 {/* Legend */}
 <div className="mt-8 pt-6 border-t border-border flex flex-wrap gap-6 text-sm">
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
 </div>
 )
}

export default CreateRawMaterial

