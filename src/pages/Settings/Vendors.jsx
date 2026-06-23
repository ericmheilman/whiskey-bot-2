import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function Vendors() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [vendors, setVendors] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 const loadVendors = async () => {
 if (!userId) {
 setError('You must be signed in to load vendors.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 console.log('Loading vendors for userId:', userId)
 const items = await dynamoDBService.scanTable('vendors', userId)
 console.log('Loaded vendors:', items.length, 'items', items)
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.name || '').localeCompare(b.name || '')
 })
 setVendors(items)
 } catch (err) {
 console.error('Error loading vendors:', err)
 setError(err.message)
 } finally {
 setLoading(false)
 }
 }

 // Load vendors from DynamoDB
 useEffect(() => {
 if (userId) {
 loadVendors()
 }
 }, [userId, location.pathname]) // Reload when pathname changes (e.g., navigating back)

 // Reload when window regains focus (user navigates back to tab)
 useEffect(() => {
 const handleFocus = () => {
 if (userId && location.pathname === '/settings/vendors') {
 loadVendors()
 }
 }
 window.addEventListener('focus', handleFocus)
 return () => window.removeEventListener('focus', handleFocus)
 }, [userId, location.pathname])

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete vendors.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this vendor?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('vendors', { id }, userId)
 // Reload vendors
 loadVendors()
 } catch (err) {
 console.error('Error deleting vendor:', err)
 alert(`Failed to delete vendor: ${err.message}`)
 }
 }

 const totalItems = vendors.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = vendors.slice(startIndex, endIndex)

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
 <h1 className="page-header-title">Vendors</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('vendors.csv', vendors)} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium btn-export-csv">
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
 Hide?
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Address 1
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Address 2
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 City
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 State
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Zip
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Country
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Email
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Phone
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Fax
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Default Tax Rate
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Credit Limit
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
 <td colSpan="14" className="px-6 py-4 text-center text-txt-muted">
 Loading vendors...
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="14" className="px-6 py-4 text-center text-red-400">
 Error: {error}
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="14" className="px-6 py-4 text-center text-txt-muted">
 No vendors found. Create your first vendor!
 </td>
 </tr>
 ) : (
 currentItems.map((vendor) => (
 <tr key={vendor.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 <div className="flex gap-2">
 <button
 onClick={() => navigate(`/settings/create-vendor`, { state: { edit: vendor } })}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDelete(vendor.id)}
 className="text-red-400 hover:text-red-300 transition-colors"
 >
 Delete
 </button>
 </div>
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary font-medium">
 {vendor.name || 'Unnamed Vendor'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.hide ? 'Yes' : 'No'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.address1 || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.address2 || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.city || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.state || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.zip || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.country || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.email || vendor.emailAddress || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.phone || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.fax || '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.defaultTaxRate || vendor.salesTaxRate ? `${vendor.defaultTaxRate || vendor.salesTaxRate}%` : '-'}
 </td>
 <td className="px-6 py-3 whitespace-nowrap text-sm text-txt-secondary">
 {vendor.creditLimit ? `$${vendor.creditLimit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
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

export default Vendors
