import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function EmptyBarrels() {
 const userId = useUserId()
 const [activeTab, setActiveTab] = useState('inventory') // 'inventory' or 'dumped'
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [barrels, setBarrels] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load empty barrels from DynamoDB
 useEffect(() => {
 if (userId) {
 loadBarrels()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadBarrels()
 } else {
 setLoading(false)
 setError('You must be signed in to load empty barrels.')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId, activeTab])

 const loadBarrels = async () => {
 if (!userId) {
 setError('You must be signed in to load empty barrels.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 
 if (activeTab === 'inventory') {
 // Load empty barrels from inventory
 const items = await dynamoDBService.scanTable('empty_barrels', userId).catch(() => [])
 // Filter for empty barrels
 const emptyItems = items.filter(item => 
 item.status === 'empty' || item.isEmpty === true || !item.status
 )
 // Sort by barrel number
 emptyItems.sort((a, b) => {
 const numA = parseInt(a.barrelNumber || a.barrelId || '0') || 0
 const numB = parseInt(b.barrelNumber || b.barrelId || '0') || 0
 return numA - numB
 })
 setBarrels(emptyItems)
 } else {
 // Load dumped barrels
 const items = await dynamoDBService.scanTable('barrel_dumps', userId).catch(() => [])
 // Filter for completed dumps
 const dumpedItems = items.filter(item => 
 item.status && (item.status.toLowerCase() === 'completed' || item.status.toLowerCase() === 'dumped')
 )
 // Sort by dump date (newest first)
 dumpedItems.sort((a, b) => {
 const dateA = new Date(a.timestamp || a.dateEntered || 0)
 const dateB = new Date(b.timestamp || b.dateEntered || 0)
 return dateB - dateA
 })
 setBarrels(dumpedItems)
 }
 } catch (err) {
 console.error('Error loading empty barrels:', err)
 setError(err.message)
 setBarrels([])
 } finally {
 setLoading(false)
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
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Barrels
 </span>
 </div>
 <h1 className="text-title text-txt-primary mb-6">
 Empty Barrels
 </h1>

 {/* Navigation Tabs */}
 <div className="flex gap-2 mb-6">
 <button
 onClick={() => setActiveTab('inventory')}
 className={`px-6 py-3 rounded-button font-semibold transition-colors duration-150 ${
 activeTab === 'inventory'
 ? 'bg-raised border border-border text-txt-primary '
 : 'bg-raised border-2 border-border text-txt-secondary hover:bg-raised'
 }`}
 >
 Barrel Inventory
 </button>
 <button
 onClick={() => setActiveTab('dumped')}
 className={`px-6 py-3 rounded-button font-semibold transition-colors duration-150 ${
 activeTab === 'dumped'
 ? 'bg-raised border border-border text-txt-primary '
 : 'bg-raised border-2 border-border text-txt-secondary hover:bg-raised'
 }`}
 >
 Dumped Barrels
 </button>
 </div>
 </div>

 {/* Content Area */}
 <div className="form-container p-8 border border-border min-h-[500px]">
 {loading ? (
 <div className="flex items-center justify-center h-64">
 <div className="text-txt-muted text-lg">Loading {activeTab === 'inventory' ? 'barrel inventory' : 'dumped barrels'}...</div>
 </div>
 ) : error ? (
 <div className="flex items-center justify-center h-64">
 <div className="text-red-400 text-lg">Error: {error}</div>
 </div>
 ) : currentItems.length === 0 ? (
 <div className="flex items-center justify-center h-64">
 <div className="text-center">
 <div className="p-4 rounded-full bg-raised mb-4 inline-block">
 <svg className="w-12 h-12 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">
 {activeTab === 'inventory' 
 ? 'No empty barrels in inventory' 
 : 'No dumped barrels found'}
 </p>
 </div>
 </div>
 ) : (
 <>
 {/* Table Container */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 {activeTab === 'inventory' ? (
 <>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Barrel Number
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Barrel Type
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Cooperage Size
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Location
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Status
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </>
 ) : (
 <>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Barrel Number
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Dump Date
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
 Quantity
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider cursor-pointer hover:text-accent-gold transition-colors group">
 <div className="flex items-center gap-2">
 Target Tank
 <svg className="h-4 w-4 text-txt-muted group-hover:text-accent-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </>
 )}
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {currentItems.map((barrel) => (
 <tr key={barrel.id} className="hover:bg-raised transition-colors duration-150">
 {activeTab === 'inventory' ? (
 <>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{barrel.barrelNumber || barrel.barrelId || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.barrelType || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.cooperageSize || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.location || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.status || 'Empty'}</div>
 </td>
 </>
 ) : (
 <>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{barrel.barrelNumber || barrel.barrelId || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">
 {barrel.timestamp 
 ? new Date(barrel.timestamp).toLocaleDateString()
 : barrel.dateEntered 
 ? new Date(barrel.dateEntered).toLocaleDateString()
 : '—'}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.internalSpiritType || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.qty || barrel.quantity || '—'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{barrel.targetTank || '—'}</div>
 </td>
 </>
 )}
 </tr>
 ))}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 {totalItems > 0 && (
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

 <div className="flex items-center gap-3 mb-4 sm:mb-0">
 <span className="text-txt-secondary">
 <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
 </span>
 </div>
 </div>
 )}
 </div>
 </>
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

export default EmptyBarrels
