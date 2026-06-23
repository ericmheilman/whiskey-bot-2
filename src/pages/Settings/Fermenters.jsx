import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function Fermenters() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [fermenters, setFermenters] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load fermenters from DynamoDB
 useEffect(() => {
 loadFermenters()
 }, [])

 const loadFermenters = async () => {
 if (!userId) {
 setError('You must be signed in to load fermenters.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 const items = await dynamoDBService.scanTable('fermenters', userId)
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.name || '').localeCompare(b.name || '')
 })
 setFermenters(items)
 } catch (err) {
 console.error('Error loading fermenters:', err)
 setError(err.message)
 } finally {
 setLoading(false)
 }
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete fermenters.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this fermenter?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('fermenters', { id }, userId)
 // Reload fermenters
 loadFermenters()
 } catch (err) {
 console.error('Error deleting fermenter:', err)
 alert(`Failed to delete fermenter: ${err.message}`)
 }
 }

 const formatCapacity = (fermenter) => {
 if (!fermenter.capacity) return ''
 const value = fermenter.capacity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
 const unit = fermenter.capacityUnit === 'liters' ? 'L' : 'WG'
 return `${value} ${unit}`
 }

 const formatTareWeight = (fermenter) => {
 if (!fermenter.tareWeight) return ''
 const value = fermenter.tareWeight.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
 const unit = fermenter.tareWeightUnit === 'kilograms' ? 'kg' : 'lb'
 return `${value} ${unit}`
 }

 const totalItems = fermenters.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = fermenters.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 return (
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="flex items-center justify-between mb-6">
 <h1 className="page-header-title">Fermenters</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('fermenters.csv', fermenters)} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>

 <div className="bg-raised rounded-button border border-border overflow-hidden">
 <div className="overflow-x-auto">
 <table className="min-w-full divide-y divide-border">
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">
 Commands
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Name
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Serial #
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Sort Order
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Capacity (WG)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Tare Wt (lb)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Capacity (L)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="table-body">
 {loading ? (
 <tr>
 <td colSpan="7" className="px-6 py-4 text-center text-txt-muted">
 Loading fermenters...
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="7" className="px-6 py-4 text-center text-red-400">
 Error: {error}
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="7" className="px-6 py-4 text-center text-txt-muted">
 No fermenters found. Create your first fermenter!
 </td>
 </tr>
 ) : (
 currentItems.map((fermenter) => (
 <tr key={fermenter.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 <div className="flex gap-2">
 <button
 onClick={() => navigate(`/settings/create-fermenter`, { state: { edit: fermenter } })}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDelete(fermenter.id)}
 className="text-red-400 hover:text-red-300 transition-colors"
 >
 Delete
 </button>
 </div>
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary font-medium">
 {fermenter.name || 'Unnamed Fermenter'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {fermenter.serialNumber || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {fermenter.sortOrder || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {formatCapacity(fermenter) || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {formatTareWeight(fermenter) || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {fermenter.capacityUnit === 'liters' ? formatCapacity(fermenter) : '-'}
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border">
 <div className="flex items-center space-x-2 mb-2 sm:mb-0">
 <button
 onClick={() => handlePageChange(1)}
 disabled={currentPage === 1}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 ««
 </button>
 <button
 onClick={() => handlePageChange(currentPage - 1)}
 disabled={currentPage === 1}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 «
 </button>
 <span className="text-txt-secondary">
 Page{' '}
 <input
 type="number"
 value={currentPage}
 onChange={(e) => handlePageChange(Number(e.target.value))}
 className="w-12 text-center bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />{' '}
 of {totalPages || 1}
 </span>
 <button
 onClick={() => handlePageChange(currentPage + 1)}
 disabled={currentPage === totalPages}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 »
 </button>
 <button
 onClick={() => handlePageChange(totalPages)}
 disabled={currentPage === totalPages}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
 >
 »»
 </button>
 </div>

 <div className="flex items-center space-x-2 text-txt-secondary mb-2 sm:mb-0">
 <span>Items per page:</span>
 <select
 value={itemsPerPage}
 onChange={handleItemsPerPageChange}
 className="bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 >
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 </div>

 <div className="text-txt-secondary mb-2 sm:mb-0">
 {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
 </div>
 </div>
 </div>
 </div>
 )
}

export default Fermenters
