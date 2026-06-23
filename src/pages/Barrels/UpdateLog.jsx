import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function UpdateLog() {
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(10)
 const [currentPage, setCurrentPage] = useState(1)
 const [updates, setUpdates] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load update log from DynamoDB
 useEffect(() => {
 if (userId) {
 loadUpdates()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadUpdates()
 } else {
 setLoading(false)
 setError('You must be signed in to load update log.')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadUpdates = async () => {
 if (!userId) {
 setError('You must be signed in to load update log.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 // Load from barrel_update_logs or similar table
 const items = await dynamoDBService.scanTable('barrel_update_logs', userId).catch(() => [])
 // Sort by date (newest first)
 items.sort((a, b) => {
 const dateA = new Date(a.date || a.timestamp || 0)
 const dateB = new Date(b.date || b.timestamp || 0)
 return dateB - dateA
 })
 setUpdates(items)
 } catch (err) {
 console.error('Error loading update log:', err)
 setError(err.message)
 setUpdates([])
 } finally {
 setLoading(false)
 }
 }

 const totalItems = updates.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = updates.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const handleDetails = (update) => {
 // TODO: Implement details view
 console.log('View details for update:', update)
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
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <h1 className="text-title text-txt-primary">
 Barrel Update Log
 </h1>
 <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('barrel-updates.csv', updates)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>
 </div>

 {/* Table Container */}
 <div className="flex-1 flex flex-col relative overflow-hidden rounded-card bg-surface border border-border min-h-0">
 {/* Background decoration */}
 
 <div className="flex-1 overflow-auto">
 <table className="table-fixed w-full divide-y divide-border-subtle">
 <colgroup>
 <col className="w-[6%]" />
 <col className="w-[8%]" />
 <col className="w-[8%]" />
 <col className="w-[10%]" />
 <col className="w-[6%]" />
 <col className="w-[18%]" />
 <col className="w-[18%]" />
 <col className="w-[18%]" />
 </colgroup>
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight">
 Details
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Col.</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Id</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Date</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Mod Cnt</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Impacted Ids</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Impacted Fields</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-semibold text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Notes</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="8" className="px-6 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading update log...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="8" className="px-6 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="8" className="px-6 py-12 text-center">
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
 currentItems.map((update) => {
 const col = update.col || update.collection || '—'
 const id = update.id || update.updateId || '—'
 const date = update.date || update.timestamp || ''
 const dateDisplay = date ? new Date(date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'
 const modCnt = update.modCnt || update.modificationCount || '—'
 const impactedIds = update.impactedIds || update.impactedIdsList || '—'
 const impactedFields = update.impactedFields || update.impactedFieldsList || '—'
 const notes = update.notes || '—'
 
 return (
 <tr key={update.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-1.5 py-1.5 overflow-hidden">
 <button
 onClick={() => handleDetails(update)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium text-[11px]"
 title="View Details"
 >
 D
 </button>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight truncate" title={col}>{col}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-primary font-medium text-[11px] leading-tight truncate" title={id}>{id}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight truncate" title={date}>{dateDisplay}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight text-right truncate text-right" title={modCnt}>{modCnt}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight truncate" title={impactedIds}>{impactedIds}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight truncate" title={impactedFields}>{impactedFields}</div>
 </td>
 <td className="px-1.5 py-1.5 overflow-hidden">
 <div className="text-txt-secondary text-[11px] leading-tight truncate" title={notes}>{notes}</div>
 </td>
 </tr>
 )
 })
 )}
 </tbody>
 </table>
 </div>

 {/* Pagination Footer */}
 <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-6 bg-raised border-t border-border">
 <div className="flex items-center gap-2 mb-4 sm:mb-0">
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
 <select
 value={itemsPerPage}
 onChange={handleItemsPerPageChange}
 className="ml-4 bg-raised border border-border rounded-button text-txt-primary py-1.5 px-3 cursor-pointer"
 >
 <option value="10">10</option>
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 <span className="text-txt-secondary ml-2">items per page</span>
 </div>

 <div className="flex items-center gap-3 mb-4 sm:mb-0">
 <span className="text-txt-secondary">
 <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
 </span>
 <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium ">
 Help
 </button>
 </div>
 </div>
 </div>
 </div>
 )
}

export default UpdateLog
