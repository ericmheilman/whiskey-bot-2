import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function BarrelHistory() {
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [barrels, setBarrels] = useState([])
 const [loading, setLoading] = useState(false)
 const [error, setError] = useState(null)

 // Filter state
 const [filterByName, setFilterByName] = useState(true)
 const [filterByActivity, setFilterByActivity] = useState(false)
 const [barrelNames, setBarrelNames] = useState('')
 const [uploadedFile, setUploadedFile] = useState(null)

 // Load barrel history from DynamoDB
 useEffect(() => {
 if (userId && filterByName && barrelNames.trim()) {
 // Only load if we have barrel names to search
 // loadBarrelHistory()
 }
 }, [userId])

 const loadBarrelHistory = async () => {
 if (!userId) {
 setError('You must be signed in to load barrel history.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 
 let items = []
 
 if (filterByName && barrelNames.trim()) {
 // Load from barrel_history table
 const allItems = await dynamoDBService.scanTable('barrel_history', userId).catch(() => [])
 // Filter by barrel names if provided
 const namesArray = barrelNames.split('\n').map(n => n.trim()).filter(Boolean)
 if (namesArray.length > 0) {
 items = allItems.filter(item => 
 namesArray.some(name => 
 (item.barrelId || '').toString().includes(name) ||
 (item.barrelNumber || '').toString().includes(name) ||
 (item.name || '').toLowerCase().includes(name.toLowerCase())
 )
 )
 } else {
 items = allItems
 }
 } else {
 // Load all barrel history
 items = await dynamoDBService.scanTable('barrel_history', userId).catch(() => [])
 }
 
 // Sort by date (newest first)
 items.sort((a, b) => {
 const dateA = new Date(a.date || a.timestamp || 0)
 const dateB = new Date(b.date || b.timestamp || 0)
 return dateB - dateA
 })
 
 setBarrels(items)
 } catch (err) {
 console.error('Error loading barrel history:', err)
 setError(err.message)
 setBarrels([])
 } finally {
 setLoading(false)
 }
 }

 const handleSearch = () => {
 if (!filterByName && !filterByActivity) {
 alert('Please select at least one filter option.')
 return
 }
 if (filterByName && !barrelNames.trim()) {
 alert('Please enter barrel names to search.')
 return
 }
 loadBarrelHistory()
 }

 const handleFileUpload = (e) => {
 const file = e.target.files[0]
 if (file) {
 setUploadedFile(file)
 // Read CSV and populate barrel names
 const reader = new FileReader()
 reader.onload = (event) => {
 const text = event.target.result
 // Parse CSV and extract barrel names (assuming first column)
 const lines = text.split('\n').filter(line => line.trim())
 const names = lines.map(line => line.split(',')[0].trim()).filter(Boolean)
 setBarrelNames(names.join('\n'))
 }
 reader.readAsText(file)
 }
 }

 const handleFileDrop = (e) => {
 e.preventDefault()
 const file = e.dataTransfer.files[0]
 if (file && file.type === 'text/csv') {
 setUploadedFile(file)
 const reader = new FileReader()
 reader.onload = (event) => {
 const text = event.target.result
 const lines = text.split('\n').filter(line => line.trim())
 const names = lines.map(line => line.split(',')[0].trim()).filter(Boolean)
 setBarrelNames(names.join('\n'))
 }
 reader.readAsText(file)
 }
 }

 const totalItems = barrels.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = barrels.slice(startIndex, endIndex)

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
 <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
 {/* Header Section */}
 <div className="flex-shrink-0 mb-4">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Barrels
 </span>
 </div>
 <h1 className="text-title text-txt-primary">
 Barrel History
 </h1>
 </div>

 {/* Filter and Import Section */}
 <div className="form-container p-8 mb-8 border border-border">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
 {/* Filter By Section */}
 <div className="space-y-6">
 <h2 className="text-heading text-txt-secondary">Filter By</h2>
 
 <div className="space-y-4">
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 checked={filterByName}
 onChange={(e) => setFilterByName(e.target.checked)}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Get barrels by name</span>
 </label>
 
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 checked={filterByActivity}
 onChange={(e) => setFilterByActivity(e.target.checked)}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Get barrels by Activity date and type</span>
 </label>
 </div>

 {filterByName && (
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Roll barrels by names
 </label>
 <textarea
 value={barrelNames}
 onChange={(e) => setBarrelNames(e.target.value)}
 rows={8}
 className="w-full px-4 py-3 textarea-dark resize-y"
 placeholder="Enter barrel names, one per line..."
 />
 </div>
 )}
 </div>

 {/* CSV Import Section */}
 <div className="space-y-6">
 <h2 className="text-heading text-txt-secondary">CSV Import</h2>
 
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Select file to import...
 </label>
 <div
 onDrop={handleFileDrop}
 onDragOver={(e) => e.preventDefault()}
 className="border-2 border-dashed border-border rounded-button p-8 text-center hover:border-accent-gold transition-colors"
 >
 <input
 type="file"
 accept=".csv"
 onChange={handleFileUpload}
 className="hidden"
 id="csv-upload"
 />
 <label
 htmlFor="csv-upload"
 className="cursor-pointer inline-block px-6 py-3 bg-raised border border-border text-txt-primary rounded-button hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold "
 >
 Select file to import...
 </label>
 <p className="mt-4 text-txt-muted">Drop files here to upload</p>
 {uploadedFile && (
 <p className="mt-2 text-sm text-accent-gold font-medium">
 File selected: {uploadedFile.name}
 </p>
 )}
 </div>
 </div>
 </div>
 </div>

 {/* Search Button */}
 <div className="mt-8 flex justify-center">
 <button
 onClick={handleSearch}
 className="px-8 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-bold text-lg"
 >
 Search
 </button>
 </div>
 </div>

 {/* Table Container */}
 <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
 {/* Background decoration */}
 
 {/* Table Header with Actions */}
 <div className="flex items-center justify-between p-6 bg-raised border-b border-border">
 <div className="flex items-center gap-4">
 <h3 className="text-sm font-medium text-txt-primary">Barrel History Results</h3>
 </div>
 <div className="flex gap-3">
 <button className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold flex items-center gap-2">
 BULK ACTIONS
 </button>
 <button onClick={() => exportToCsv('barrel-history.csv', barrels)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>

 <div className="flex-1 overflow-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 1 Barrel id
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Activity
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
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
 Internal Spirit Type
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Proof Gal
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
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Wine Gal
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Net Weight
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Stock
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Type
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Date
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
 <td colSpan="11" className="px-6 py-12 text-center">
 <div className="text-txt-muted">Loading barrel history...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="11" className="px-6 py-12 text-center">
 <div className="text-red-400">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="11" className="px-6 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No barrel history found. Use the filters above to search.</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((barrel) => (
 <tr key={barrel.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{barrel.barrelId || barrel.barrelNumber || barrel.id || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.activity || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{barrel.name || barrel.barrelName || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.internalSpiritType || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.proofGal ? barrel.proofGal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.proof ? barrel.proof.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.wineGal ? barrel.wineGal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.netWeight ? barrel.netWeight.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.stock || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.type || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.date ? new Date(barrel.date).toLocaleDateString() : barrel.timestamp ? new Date(barrel.timestamp).toLocaleDateString() : '—'}
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 {totalItems > 0 && (
 <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-6 bg-raised border-t border-border">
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

 <div className="flex items-center gap-3 mb-4 sm:mb-0">
 <span className="text-txt-secondary">
 <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
 </span>
 </div>
 </div>
 )}
 </div>

 {/* Help Button - Bottom Right */}
 <div className="fixed bottom-6 right-6">
 <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center">
 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </button>
 </div>
 </div>
 )
}

export default BarrelHistory
