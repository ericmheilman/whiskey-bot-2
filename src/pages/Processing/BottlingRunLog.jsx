import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import BulkUploadModal from '../../components/BulkUploadModal'
import { bottlingRunsConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function BottlingRunLog() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [runs, setRuns] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const [showBulkUpload, setShowBulkUpload] = useState(false)
 const [overviewItem, setOverviewItem] = useState(null)
 const [editItem, setEditItem] = useState(null)

 // Load bottling runs from DynamoDB
 useEffect(() => {
 if (userId) {
 loadRuns()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadRuns()
 } else {
 setLoading(false)
 setError('You must be signed in to load bottling runs.')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadRuns = async () => {
 if (!userId) {
 setError('You must be signed in to load bottling runs.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 // Load from bottling_runs table
 const items = await dynamoDBService.scanTable('bottling_runs', userId).catch(() => [])
 // Sort by timestamp (newest first)
 items.sort((a, b) => {
 const dateA = new Date(a.timestamp || a.date || 0)
 const dateB = new Date(b.timestamp || b.date || 0)
 return dateB - dateA
 })
 setRuns(items)
 } catch (err) {
 console.error('Error loading bottling runs:', err)
 setError(err.message)
 setRuns([])
 } finally {
 setLoading(false)
 }
 }

 const totalItems = runs.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = runs.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const handleOverview = (run) => {
 if (run) setOverviewItem(run)
 }

 const handleEditItem = (run) => {
 if (run) setEditItem(run)
 }

 const handleDelete = async (id) => {
 if (!userId) { alert('You must be signed in to delete bottling runs.'); return }
 if (!window.confirm('Are you sure you want to delete this bottling run?')) return
 try {
 await dynamoDBService.deleteItem('bottling_runs', { id }, userId)
 loadRuns()
 } catch (err) {
 console.error('Error deleting bottling run:', err)
 alert(`Failed to delete: ${err.message}`)
 }
 }

 const handleBatchChecks = (run) => {
 // TODO: Implement batch checks
 console.log('Batch checks for bottling run:', run)
 }

 const handleFillProof = (run) => {
 // TODO: Implement fill proof
 console.log('Fill proof for bottling run:', run)
 }

 const handlePrintCaseLabels = (run) => {
 // TODO: Implement print case labels
 console.log('Print case labels for bottling run:', run)
 }

 const formatNumber = (num) => {
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : num
 }

 const formatCurrency = (num) => {
 if (num === '' || num === null || num === undefined) return '$0.00'
 return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
 }

 const getUserDisplay = (logUser) => {
 if (!logUser) return '—'
 // If it looks like an email, display it
 if (logUser.includes('@')) return logUser
 // If it's the current authenticated user's ID, display their email
 if (authUser?.sub && logUser === authUser.sub) {
 return authUser.email || 'Current User'
 }
 // If it's a UUID (database ID), hide it - check for UUID pattern (36 chars with dashes)
 if (typeof logUser === 'string' && logUser.length === 36 && logUser.includes('-')) {
 const parts = logUser.split('-')
 if (parts.length === 5) {
 const isHex = parts.every(part => {
 if (part.length === 0) return false
 for (let i = 0; i < part.length; i++) {
 const char = part[i].toLowerCase()
 if (!((char >= '0' && char <= '9') || (char >= 'a' && char <= 'f'))) {
 return false
 }
 }
 return true
 })
 if (isHex) {
 return '—' // Hide UUIDs
 }
 }
 }
 // Otherwise, display the provided user string
 return logUser
 }

 return (
 <>
 <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
 {/* Header Section */}
 <div className="flex-shrink-0 mb-4">
 <div className="flex items-center gap-3 mb-4">

 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Processing
 </span>
 </div>
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <h1 className="text-title text-txt-primary">
 Bottling Run Log
 </h1>
 <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('bottling-runs.csv', runs)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
 Export CSV
</button>
<button onClick={() => setShowBulkUpload(true)} className="px-4 py-2 bg-accent-gold/10 border border-accent-gold/30 text-accent-gold rounded-card hover:bg-accent-gold/20 hover:border-accent-gold/50 transition-colors duration-150 font-semibold text-sm flex items-center gap-2">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l4 4m0 0l4-4m-4 4V4" /></svg>
 Bulk Upload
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
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[4.5%]" />
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[4.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 <col className="w-[3.5%]" />
 </colgroup>
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Run #</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Lot #</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Prod #</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Start CS</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">End CS</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Lot Name</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Ts</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Source Tank</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Spirit</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Recipe</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Prod Mstr</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">TTB #</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Cases</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Lbs In</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Start PG</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">PG Bottled</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">PG Rec</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">PG Loss</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">% Loss</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Labor H</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Total V</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Total S</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">User</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 <span className="truncate">File</span>
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="25" className="px-6 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading bottling runs...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="25" className="px-6 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="25" className="px-6 py-12 text-center">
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
 currentItems.map((run) => {
 const runNumber = run.bottlingRunNumber || run.runNumber || run.id || '—'
 const lotNumber = run.lotNumber || run.lotId || '—'
 const productNumber = run.productNumber || run.productId || '—'
 const startCS = run.startCSSerial || run.startCaseSerial || '—'
 const endCS = run.endCSSerial || run.endCaseSerial || '—'
 const lotName = run.lotName || '—'
 const timestamp = run.timestamp || run.date || ''
 const timestampDisplay = timestamp ? new Date(timestamp).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'
 const sourceTank = run.sourceTank || '—'
 const spiritType = run.internalSpiritType || '—'
 const recipe = run.recipe || '—'
 const productMstr = run.productMaster || run.productMstr || '—'
 const ttbFormula = run.ttbFormulaNumber || run.ttbFormulaId || '—'
 const totalCases = formatNumber(run.totalCases)
 const totalLbsIn = formatNumber(run.totalLbsIn)
 const startPG = formatNumber(run.startingPGInTank)
 const pgBottled = formatNumber(run.totalPGBottled)
 const pgRec = formatNumber(run.totalPGRec)
 const pgLoss = formatNumber(run.pgLoss)
 const percentLoss = run.percentLossGain !== undefined && run.percentLossGain !== null ? `${formatNumber(run.percentLossGain)}%` : '0.00%'
 const laborHours = formatNumber(run.laborHours || 0)
 const totalV = formatCurrency(run.totalV || 0)
 const totalS = formatCurrency(run.totalS || 0)
 const user = getUserDisplay(run.user || run.userEmail || run.ownerId)

 return (
 <tr key={run.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="flex items-center gap-1">
 <button
 onClick={() => handleDelete(run.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium"
 title="Delete"
 >
 D
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEditItem(run)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Edit"
 >
 E
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleOverview(run)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Overview"
 >
 O
 </button>
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight font-medium">
 <div className="truncate" title={runNumber}>{runNumber}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotNumber}>{lotNumber}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={productNumber}>{productNumber}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={startCS}>{startCS}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={endCS}>{endCS}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotName}>{lotName}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={timestamp}>{timestampDisplay}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={sourceTank}>{sourceTank}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={spiritType}>{spiritType}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={recipe}>{recipe}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={productMstr}>{productMstr}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={ttbFormula}>{ttbFormula}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalCases}>{totalCases || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalLbsIn}>{totalLbsIn || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={startPG}>{startPG || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pgBottled}>{pgBottled || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pgRec}>{pgRec || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pgLoss}>{pgLoss || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={percentLoss}>{percentLoss}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={laborHours}>{laborHours || '0.00'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalV}>{totalV}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalS}>{totalS}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={user}>{user}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <select className="bg-raised border border-border rounded text-txt-primary text-[11px] px-1 py-0.5 w-full">
 <option>Select Option</option>
 </select>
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

 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadRuns() }}
  uploadConfig={bottlingRunsConfig}
 />

 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={bottlingRunsConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={bottlingRunsConfig} onSaveComplete={() => { setEditItem(null); loadRuns() }} />
 </>
 )
}

export default BottlingRunLog
