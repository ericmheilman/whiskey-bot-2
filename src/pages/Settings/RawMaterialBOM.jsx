import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

function RawMaterialBOM() {
 const navigate = useNavigate()
 const location = useLocation()
 
 // Get the raw material data from location state, or use defaults
 const rawMaterial = location.state?.rawMaterial || {
 id: 1,
 name: '375 ml bottle white',
 materialClass: 'Packaging',
 unitOfMeas: 'Each'
 }

 const [bomItems, setBomItems] = useState([])

 // Check if a new BOM item was added from the create page
 useEffect(() => {
 if (location.state?.newBOMItem) {
 const newItem = {
 id: Date.now(),
 name: location.state.newBOMItem.rawMaterial || '',
 unitsPerCreatedUnit: location.state.newBOMItem.unitsPerCreatedUnit || ''
 }
 setBomItems(prev => [...prev, newItem])
 // Clear the state to avoid re-adding on re-render
 navigate(location.pathname, { replace: true, state: { rawMaterial } })
 }
 }, [location.state, navigate, location.pathname, rawMaterial])

 const handleAddNew = () => {
 navigate('/settings/create-bom-item', { state: { rawMaterial } })
 }

 const handleBOMItemChange = (id, field, value) => {
 setBomItems(bomItems.map(item => 
 item.id === id ? { ...item, [field]: value } : item
 ))
 }

 const handleRemoveBOMItem = (id) => {
 setBomItems(bomItems.filter(item => item.id !== id))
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
 <h1 className="text-title text-txt-primary mb-4">
 Raw Material BOM
 </h1>
 </div>

 {/* Raw Material Details */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 mb-6">
 <div className="relative">
 <h2 className="text-heading text-txt-primary mb-6">Raw Material Details</h2>
 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
 <div>
 <label className="block text-accent-gold font-semibold mb-2">Name</label>
 <div className="text-txt-primary text-lg">{rawMaterial.name}</div>
 </div>
 <div>
 <label className="block text-accent-gold font-semibold mb-2">Material Class</label>
 <div className="text-txt-primary text-lg">{rawMaterial.materialClass}</div>
 </div>
 <div>
 <label className="block text-accent-gold font-semibold mb-2">Unit of Measure</label>
 <div className="text-txt-primary text-lg">{rawMaterial.unitOfMeas}</div>
 </div>
 </div>
 </div>
 </div>

 {/* BOM Section */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 mb-6">
 <div className="relative">
 <div className="flex items-center justify-between mb-6">
 <div>
 <h2 className="text-heading text-txt-primary mb-2">BOM, To Assemble 1 Unit</h2>
 <h3 className="text-sm font-semibold text-accent-gold">Bill of Materials</h3>
 </div>
 <button
 onClick={handleAddNew}
 className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold flex items-center gap-2"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
 </svg>
 Add New
 </button>
 </div>

 {bomItems.length > 0 ? (
 <div className="overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Name
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Units Per Created Unit
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Actions
 </th>
 </tr>
 </thead>
 <tbody className="bg-raised divide-y divide-border-subtle">
 {bomItems.map((item) => (
 <tr key={item.id} className="hover:bg-base/70 transition-colors duration-150">
 <td className="px-6 py-4">
 <input
 type="text"
 value={item.name}
 onChange={(e) => handleBOMItemChange(item.id, 'name', e.target.value)}
 className="w-full px-3 py-2 bg-raised border border-border rounded-button text-txt-primary "
 placeholder="Select material"
 />
 </td>
 <td className="px-6 py-4">
 <input
 type="number"
 value={item.unitsPerCreatedUnit}
 onChange={(e) => handleBOMItemChange(item.id, 'unitsPerCreatedUnit', e.target.value)}
 step="0.01"
 className="w-full px-3 py-2 bg-raised border border-border rounded-button text-txt-primary "
 placeholder="0.00"
 />
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <button
 onClick={() => handleRemoveBOMItem(item.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
 </svg>
 </button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 ) : (
 <div className="text-center py-12 bg-raised rounded-card border border-border-subtle">
 <p className="text-txt-muted">No BOM items added yet. Click "Add New" to get started.</p>
 </div>
 )}
 </div>
 </div>

 {/* Back Link */}
 <div className="mb-8">
 <button
 onClick={() => navigate('/settings/raw-materials')}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium flex items-center gap-2"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
 </svg>
 Back to Raw Materials
 </button>
 </div>

 {/* Footer Status Messages */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border-subtle p-6">
 <div className="flex flex-wrap gap-6 text-sm">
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

export default RawMaterialBOM

