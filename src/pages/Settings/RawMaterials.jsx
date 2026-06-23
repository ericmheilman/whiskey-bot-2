import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function SettingsRawMaterials() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [rawMaterials, setRawMaterials] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load raw materials from DynamoDB
 useEffect(() => {
 loadRawMaterials()
 }, [])

 const loadRawMaterials = async () => {
 if (!userId) {
 setError('You must be signed in to load raw materials.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 const items = await dynamoDBService.scanTable('raw_materials', userId)
 // Sort by name
 items.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
 setRawMaterials(items)
 } catch (err) {
 console.error('Error loading raw materials:', err)
 setError(err.message)
 } finally {
 setLoading(false)
 }
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete raw materials.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this raw material?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('raw_materials', { id }, userId)
 loadRawMaterials()
 } catch (err) {
 console.error('Error deleting raw material:', err)
 alert(`Failed to delete raw material: ${err.message}`)
 }
 }

 const totalItems = rawMaterials.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = rawMaterials.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const handleEdit = (id) => {
 const material = rawMaterials.find(item => item.id === id)
 navigate('/settings/create-raw-material', { state: { edit: material } })
 }

 const handleBOM = (id) => {
 const material = rawMaterials.find(item => item.id === id)
 navigate('/settings/raw-material-bom', { state: { rawMaterial: material } })
 }

 return (
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <h1 className="text-title text-txt-primary">
 Raw Materials
 </h1>
 <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('raw-materials.csv', rawMaterials)} className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>
 </div>

 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Commands
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Name
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Hide?
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Description
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Unit of Meas.
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Material Class
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 TTB Material...
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Vendors
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="9" className="px-6 py-12 text-center">
 <div className="text-txt-muted">Loading raw materials...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="9" className="px-6 py-12 text-center">
 <div className="text-red-400">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="9" className="px-6 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No raw materials found. Create your first one!</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((item) => (
 <tr key={item.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="flex items-center gap-3">
 <button
 onClick={() => handleEdit(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleBOM(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 BOM Materials
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDelete(item.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium"
 >
 Delete
 </button>
 </div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-primary font-medium">{item.name}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.hide ? 'true' : 'false'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.description || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.unitOfMeasure || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.materialClass || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.ttbMaterialKind || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">—</div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-raised border-t border-border">
 <div className="flex items-center gap-2 mb-4 sm:mb-0">
 <button
 onClick={() => handlePageChange(1)}
 disabled={currentPage === 1}
 className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
 >
 ««
 </button>
 <button
 onClick={() => handlePageChange(currentPage - 1)}
 disabled={currentPage === 1}
 className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
 >
 «
 </button>
 <span className="text-txt-secondary px-4">
 Page{' '}
 <input
 type="number"
 value={currentPage}
 onChange={(e) => handlePageChange(Number(e.target.value))}
 min="1"
 max={totalPages || 1}
 className="w-14 text-center bg-raised border border-border rounded-button text-txt-primary py-1"
 />{' '}
 of <span className="font-semibold text-accent-gold">{totalPages || 1}</span>
 </span>
 <button
 onClick={() => handlePageChange(currentPage + 1)}
 disabled={currentPage === totalPages}
 className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
 >
 »
 </button>
 <button
 onClick={() => handlePageChange(totalPages)}
 disabled={currentPage === totalPages}
 className="px-3 py-2 rounded-button bg-raised text-txt-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 font-medium"
 >
 »»
 </button>
 </div>

 <div className="flex items-center gap-3 text-txt-secondary mb-4 sm:mb-0">
 <span className="text-sm">Items per page:</span>
 <select
 value={itemsPerPage}
 onChange={handleItemsPerPageChange}
 className="bg-raised border border-border rounded-button text-txt-primary py-1.5 px-3 cursor-pointer"
 >
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 </div>

 <div className="text-txt-secondary mb-4 sm:mb-0">
 {totalItems === 0 ? (
 '0 - 0 of 0 items'
 ) : (
 <span>
 <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
 </span>
 )}
 </div>

 <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium ">
 Help
 </button>
 </div>
 </div>
 </div>
 )
}

export default SettingsRawMaterials
