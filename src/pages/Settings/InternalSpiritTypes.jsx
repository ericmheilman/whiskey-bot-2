import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function InternalSpiritTypes() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [spiritTypes, setSpiritTypes] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load spirit types from DynamoDB once the userId is available
 useEffect(() => {
 if (userId) loadSpiritTypes()
 }, [userId])

 const loadSpiritTypes = async () => {
 if (!userId) {
 setError('You must be signed in to load spirit types.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 const items = await dynamoDBService.scanTable('internal_spirit_types', userId)
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.internalSpiritType || '').localeCompare(b.internalSpiritType || '')
 })
 setSpiritTypes(items)
 } catch (err) {
 console.error('Error loading spirit types:', err)
 setError(err.message)
 } finally {
 setLoading(false)
 }
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete spirit types.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this internal spirit type?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('internal_spirit_types', { id }, userId)
 loadSpiritTypes()
 } catch (err) {
 console.error('Error deleting spirit type:', err)
 alert(`Failed to delete spirit type: ${err.message}`)
 }
 }

 const totalItems = spiritTypes.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = spiritTypes.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const handleDetails = (spiritType) => {
 // TODO: Implement details view modal or page
 console.log('View details for spirit type:', spiritType)
 }

 const handleEdit = (spiritType) => {
 navigate('/settings/new-internal-spirit-type', { state: { edit: spiritType } })
 }

 const handleBotanicals = (id) => {
 console.log('Botanicals for spirit type:', id)
 // TODO: Implement botanicals functionality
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
 Internal Spirit Types
 </h1>
 <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/settings/new-internal-spirit-type')}
              className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card hover:bg-accent-gold-light transition-colors duration-150 font-semibold flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              NEW INTERNAL SPIRIT TYPE
            </button>
<button onClick={() => exportToCsv('internal-spirit-types.csv', spiritTypes)} className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium btn-export-csv">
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
 Internal Spir...
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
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
 Sort...
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Reporting C...
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 If Whiskey
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Production Part 2
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Production Part 4
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Processing Part 3
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Processing Part 4
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Wine Processing B...
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Imported
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Bottled Imp.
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
 <td colSpan="13" className="px-6 py-12 text-center">
 <div className="text-txt-muted">Loading spirit types...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="13" className="px-6 py-12 text-center">
 <div className="text-red-400">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="13" className="px-6 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No spirit types found. Create your first one!</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((item) => (
 <tr key={item.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="flex items-center gap-3">
 <button
 onClick={() => handleDetails(item)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Details
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEdit(item)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleBotanicals(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Botanicals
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
 <div className="text-txt-primary font-medium">{item.internalSpiritType || 'Unnamed'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.hide ? 'Yes' : 'No'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.sortOrder || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.reportingColumn || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.whiskeyKind || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.productionPart2 || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.productionPart4 || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.processingPart3 || '—'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.processingPart4 || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.wineProcessingBulk ? 'true' : 'false'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.imported ? 'true' : 'false'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.bottledImported ? 'true' : 'false'}</div>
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

export default InternalSpiritTypes
