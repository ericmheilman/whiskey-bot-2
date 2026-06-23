import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function FermMoveLog() {
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [fermenterMoves, setFermenterMoves] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load fermenter moves from DynamoDB
 useEffect(() => {
 if (userId) {
 loadFermenterMoves()
 } else {
 const timer = setTimeout(() => {
 if (userId) {
 loadFermenterMoves()
 } else {
 setError('You must be signed in to load fermenter moves.')
 setLoading(false)
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadFermenterMoves = async () => {
 if (!userId) {
 setError('You must be signed in to load fermenter moves.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 console.log('Loading fermenter moves for userId:', userId)
 const items = await dynamoDBService.scanTable('fermenter_moves', userId)
 console.log('Loaded fermenter moves:', items.length, 'items')
 // Sort by move date (newest first)
 items.sort((a, b) => {
 const dateA = new Date(a.moveDate || a.timestamp || a.createdAt || 0)
 const dateB = new Date(b.moveDate || b.timestamp || b.createdAt || 0)
 return dateB - dateA
 })
 setFermenterMoves(items)
 } catch (err) {
 console.error('Error loading fermenter moves:', err)
 setError(err.message || 'Failed to load fermenter moves')
 } finally {
 setLoading(false)
 }
 }

 const totalItems = fermenterMoves.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = fermenterMoves.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const formatNumber = (num) => {
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : num
 }

 const formatCurrency = (num) => {
 if (num === '' || num === null || num === undefined) return '$0.00'
 return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete fermenter moves.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this fermenter move log entry?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('fermenter_moves', { id }, userId)
 loadFermenterMoves()
 } catch (err) {
 console.error('Error deleting fermenter move:', err)
 alert(`Failed to delete: ${err.message}`)
 }
 }

 return (
 <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
 <div className="flex-shrink-0 flex items-center justify-between mb-4">
 <h1 className="page-header-title">Fermenter Moves</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('fermenter-moves.csv', fermenterMoves)} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>

 <div className="flex-1 flex flex-col bg-raised rounded-button border border-border overflow-hidden min-h-0">
 <div className="flex-1 overflow-auto">
 <table className="table-fixed w-full divide-y divide-border">
 <colgroup>
 <col className="w-[4%]" />
 <col className="w-[12%]" />
 <col className="w-[7%]" />
 <col className="w-[12%]" />
 <col className="w-[12%]" />
 <col className="w-[15%]" />
 <col className="w-[9%]" />
 <col className="w-[9%]" />
 <col className="w-[9%]" />
 </colgroup>
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Move Dt</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Cook #</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Source</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Dest</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Mash Bill</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Gal</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Labor H</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Value</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="table-body">
 {loading ? (
 <tr>
 <td colSpan="9" className="px-4 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading fermenter moves...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="9" className="px-4 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="9" className="px-4 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No fermenter moves found.</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((move) => {
 const moveDate = move.moveDate || move.timestamp || ''
 const moveDateDisplay = moveDate ? new Date(moveDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : ''
 const cookNumber = move.activeCookNumber || move.cookNumber || ''
 const source = move.source || move.sourceFermenter || ''
 const destination = move.destination || move.destinationFermenter || ''
 const mashBill = move.mashBill || move.mashBillName || ''
 const gal = formatNumber(move.gal || move.volume || move.gallons)
 const laborHours = move.laborHours || ''
 const value = formatCurrency(move.value || move.totalValue || 0)
 
 return (
 <tr key={move.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <button
 onClick={() => handleDelete(move.id)}
 className="text-red-400 hover:text-red-300 transition-colors"
 title="Delete"
 >
 X
 </button>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={moveDate}>{moveDateDisplay || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={cookNumber}>{cookNumber || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight font-medium">
 <div className="truncate" title={source}>{source || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight font-medium">
 <div className="truncate" title={destination}>{destination || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={mashBill}>{mashBill || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={gal}>{gal || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={laborHours}>{laborHours || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={value}>{value || '—'}</div>
 </td>
 </tr>
 )
 })
 )}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border">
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

 <div className="flex items-center space-x-4 text-txt-secondary mb-2 sm:mb-0">
 <div className="flex items-center space-x-2">
 <span>Items per page:</span>
 <select
 value={itemsPerPage}
 onChange={handleItemsPerPageChange}
 className="bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 px-2 py-1"
 >
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 </div>
 <span className="font-semibold">
 {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
 </span>
 </div>
 </div>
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

export default FermMoveLog
