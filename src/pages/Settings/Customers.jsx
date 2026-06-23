import { useState } from 'react'
import { exportToCsv } from '../../utils/exportCsv'

function Customers() {
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const totalItems = 0 // No data initially
 const totalPages = Math.ceil(totalItems / itemsPerPage)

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
 <h1 className="page-header-title">Customers / Shipping Locations</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('customers.csv', [])} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium btn-export-csv">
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
 Tax Paid Cat.
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Prici..!
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Contact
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
 Affiliations
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Address 1 (S...)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Address 2 (S...)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 City (Shippl...)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 State (Shipp...)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center">
 Zip (Shippin...)
 <svg className="ml-1 h-4 w-4 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="table-body">
 {totalItems === 0 ? (
 <tr>
 <td colSpan="15" className="px-6 py-4 text-center text-txt-muted">
 No items to display
 </td>
 </tr>
 ) : (
 // Render data rows here when available
 <tr></tr>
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
 {totalItems === 0 ? '0 - 0 of 0 items' : `1 - ${Math.min(itemsPerPage, totalItems)} of ${totalItems} items`}
 </div>
 </div>
 </div>
 </div>
 )
}

export default Customers
