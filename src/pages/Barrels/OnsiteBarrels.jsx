import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

function OnsiteBarrels() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [barrels, setBarrels] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load onsite barrels from DynamoDB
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
 setError('You must be signed in to load barrels.')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadBarrels = async () => {
 if (!userId) {
 setError('You must be signed in to load barrels.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 const items = await dynamoDBService.scanTable('onsite_barrels', userId).catch(() => [])
 // Sort by barrel number
 items.sort((a, b) => {
 const numA = parseInt(a.barrelNumber || a.barrelId || '0') || 0
 const numB = parseInt(b.barrelNumber || b.barrelId || '0') || 0
 return numA - numB
 })
 setBarrels(items)
 } catch (err) {
 console.error('Error loading onsite barrels:', err)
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

 const handleLoadGrid = () => {
 loadBarrels()
 }

 const handleDetails = (barrel) => {
 // TODO: Implement details view
 console.log('View details for barrel:', barrel)
 }

 const handleEdit = (barrel) => {
 // TODO: Implement edit functionality
 console.log('Edit barrel:', barrel)
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete barrels.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this barrel?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('onsite_barrels', { id }, userId)
 loadBarrels()
 } catch (err) {
 console.error('Error deleting barrel:', err)
 alert(`Failed to delete barrel: ${err.message}`)
 }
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
 Onsite Barrels
 </h1>
 <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('onsite-barrels.csv', barrels)} className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium btn-export-csv">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              EXPORT CSV
            </button>
 </div>
 </div>
 </div>

 {/* Grouping Area */}
 <div className="flex-shrink-0 bg-raised border border-border rounded-button p-3 mb-4 text-txt-muted text-sm">
 Drag a column header and drop it here to group by that column
 </div>

 {/* Table Container */}
 <div className="flex-1 flex flex-col bg-raised rounded-button border border-border overflow-hidden min-h-0">
 <div className="flex-1 overflow-auto">
 <table className="table-fixed w-full divide-y divide-border">
 <colgroup>
 <col className="w-[3.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[5%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4%]" />
 <col className="w-[2.5%]" />
 </colgroup>
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Barrel #</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Barrel ID</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Spirit</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Orig PG</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Entry PG</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Coop</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Orig WG</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Empty St</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Fill Dt</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Total Age</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Cask Age</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Age/Gal</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Location</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Slot</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Rack</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Zone</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Lot Name</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Lot ID</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Notes</span>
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
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 New
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="23" className="px-6 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading barrels...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="23" className="px-6 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="23" className="px-6 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No barrels found</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((barrel) => {
 const barrelNumber = barrel.barrelNumber || '—'
 const barrelId = barrel.barrelId || '—'
 const spiritType = barrel.internalSpiritType || '—'
 const originalPG = barrel.originalPG ? barrel.originalPG.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
 const entryPG = barrel.entryPG ? barrel.entryPG.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
 const cooperage = barrel.cooperage || '—'
 const originalWG = barrel.originalWG ? barrel.originalWG.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
 const emptyStatus = barrel.emptyBarrelStatus || '—'
 const fillDate = barrel.lastFillDate ? new Date(barrel.lastFillDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'
 const totalAge = barrel.totalAgeOfSpirit || '—'
 const caskAge = barrel.caskAge || '—'
 const agePerGal = barrel.agePerGallonDay || '—'
 const location = barrel.location || '—'
 const slot = barrel.slot || '—'
 const rackhouse = barrel.rackhouse || '—'
 const zone = barrel.zone || '—'
 const lotName = barrel.internalLotName || '—'
 const lotId = barrel.lotIdentification || '—'
 const notes = barrel.barrelNotes || '—'
 const value = barrel.value ? `$${barrel.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'
 
 return (
 <tr key={barrel.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="flex items-center gap-1">
 <button
 onClick={() => handleDetails(barrel)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors"
 title="Details"
 >
 D
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEdit(barrel)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors"
 title="Edit"
 >
 E
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDelete(barrel.id)}
 className="text-red-400 hover:text-red-300 transition-colors"
 title="Delete"
 >
 X
 </button>
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight font-medium">
 <div className="truncate" title={barrelNumber}>{barrelNumber}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={barrelId}>{barrelId}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={spiritType}>{spiritType}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={originalPG}>{originalPG}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={entryPG}>{entryPG}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={cooperage}>{cooperage}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={originalWG}>{originalWG}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={emptyStatus}>{emptyStatus}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={fillDate}>{fillDate}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={totalAge}>{totalAge}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={caskAge}>{caskAge}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={agePerGal}>{agePerGal}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={location}>{location}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={slot}>{slot}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={rackhouse}>{rackhouse}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={zone}>{zone}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotName}>{lotName}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotId}>{lotId}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={notes}>{notes}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={value}>{value}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate">—</div>
 </td>
 </tr>
 )
 })
 )}
 </tbody>
 </table>
 </div>
 </div>

 {/* Pagination Footer */}
 <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border">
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
 )
}

export default OnsiteBarrels
