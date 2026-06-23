import { useState } from 'react'

function ProductMasters() {
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)

 const productMasters = [
 { id: 1, name: 'Absinthe', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Absinthe Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 109.0 },
 { id: 2, name: 'aged rum', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Rum Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 104.6 },
 { id: 3, name: 'Barrel Aged Rum', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Barrel Aged Rum Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 80.0 },
 { id: 4, name: 'Barrel Proof Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 131.1 },
 { id: 5, name: 'Barrel Proof Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '375 mL', btlPerCS: 24, proof: 122.0 },
 { id: 6, name: 'Barrel Proof Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '750 mL', btlPerCS: 6, proof: 123.9 },
 { id: 7, name: 'Blue 80', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 118.4 },
 { id: 8, name: 'Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 127.0 },
 { id: 9, name: 'Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Default Recipe', btlSize: '375 mL', btlPerCS: 24, proof: 119.1 },
 { id: 10, name: 'Bourbon Cream', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Bourbon Cream Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 114.7 },
 { id: 11, name: 'Costa Gin', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Costa Gin Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 120.7 },
 { id: 12, name: 'Crosstown Bottle in Bond Rye', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Crosstown Bottle In Bond Rye Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 115.9 },
 { id: 13, name: 'Hard Seltzer Stono', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Hard Seltzer Stono Default Recipe', btlSize: '355 mL', btlPerCS: 24, proof: 94.0 },
 { id: 14, name: 'Holy Spirit', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Vodka 190 Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 34.0 },
 { id: 15, name: "Jasper's Bourbon Barrel Gin", standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: "Jasper's Bourbon Barrel Gin Default Recipe", btlSize: '750 mL', btlPerCS: 12, proof: 100.0 },
 { id: 16, name: "Jasper's Gin", standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: "Jasper's Gin Default Recipe", btlSize: '750 mL', btlPerCS: 12, proof: 10.0 },
 { id: 17, name: 'Light Whiskey', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Light Whiskey Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 190.0 },
 { id: 18, name: 'M1 Bourbon', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'M1 Bourbon Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 109.0 },
 { id: 19, name: 'M1 C-70 Rye', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'M1 C-70 Rye Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 104.6 },
 { id: 20, name: 'M1 Rye', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'M1 Rye Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 80.0 },
 { id: 21, name: 'Mocha Cream', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Mocha Cream Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 131.1 },
 { id: 22, name: 'Peach Cream', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Peach Cream Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 122.0 },
 { id: 23, name: 'Pecan Liqueur', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Pecan Liqueur Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 123.9 },
 { id: 24, name: 'Reaper Vodka', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Reaper Vodka Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 118.4 },
 { id: 25, name: 'RS Rye', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'RS Rye Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 127.0 },
 { id: 26, name: 'Rum', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Rum Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 119.1 },
 { id: 27, name: 'Single Malt Whiskey', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Single Malt Whiskey Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 114.7 },
 { id: 28, name: 'Tolerance Liquor', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Tolerance Liquor Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 120.7 },
 { id: 29, name: 'Wheat Whiskey', standardFOB: 0.000000, standardCost: '', hide: false, sortOrder: 1, recipe: 'Wheat Whiskey Default Recipe', btlSize: '750 mL', btlPerCS: 12, proof: 115.9 },
 ]

 const totalItems = productMasters.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = productMasters.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const handleAddPackaging = (id) => {
 console.log('Add packaging for product master:', id)
 // TODO: Implement add packaging functionality
 }

 const handleEdit = (id) => {
 console.log('Edit product master:', id)
 // TODO: Implement edit functionality
 }

 const handleCopy = (id) => {
 console.log('Copy product master:', id)
 // TODO: Implement copy functionality
 }

 const handleManageTaxRates = (id) => {
 console.log('Manage tax rates for product master:', id)
 // TODO: Implement manage tax rates functionality
 }

 const handleDelete = (id) => {
 console.log('Delete product master:', id)
 // TODO: Implement delete functionality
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
 Product Masters
 </h1>
 <button className="px-5 py-2.5 btn-primary rounded-card transition-colors duration-150 font-semibold flex items-center gap-2">
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
 </svg>
 Create New
 </button>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex flex-wrap gap-3 mb-6">
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Save Layout
 </button>
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Reset Grid
 </button>
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Export to Excel
 </button>
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Export to PDF
 </button>
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Cancel Changes
 </button>
 <button className="px-4 py-2 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Save Changes
 </button>
 </div>

 {/* Grouping Instruction */}
 <div className="bg-surface rounded-card border border-border p-4 mb-6 ">
 <p className="text-txt-secondary text-sm">
 Drag a column header and drop it here to group by that column
 </p>
 </div>

 {/* Data Table */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Img
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Commands
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Name
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Standard FOB $/CS
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Standard Cost $/CS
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
 Sort Order
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Recipe
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Btl Size
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Btl/CS
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Proof
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {currentItems.length === 0 ? (
 <tr>
 <td colSpan="11" className="px-6 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No items to display</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((item) => (
 <tr key={item.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="w-8 h-8 bg-raised/20 rounded flex items-center justify-center">
 <svg className="w-5 h-5 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
 </svg>
 </div>
 </td>
 <td className="px-6 py-4">
 <div className="flex flex-wrap items-center gap-2 text-sm">
 <button
 onClick={() => handleAddPackaging(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Add Packaging
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEdit(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleCopy(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Copy
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleManageTaxRates(item.id)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Manage Tax Rates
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
 <div className="text-txt-secondary">{item.standardFOB.toFixed(6)}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.standardCost || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <input
 type="checkbox"
 checked={item.hide}
 readOnly
 className="w-4 h-4 rounded border-border bg-base text-accent-gold focus:ring-accent-gold/20"
 />
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.sortOrder}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-txt-secondary">{item.recipe}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.btlSize}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.btlPerCS}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.proof.toFixed(1)}</div>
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

export default ProductMasters
