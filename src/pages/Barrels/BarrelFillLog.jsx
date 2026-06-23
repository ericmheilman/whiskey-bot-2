import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import BulkUploadModal from '../../components/BulkUploadModal'
import { barrelFillsConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function BarrelFillLog() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [barrelFills, setBarrelFills] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const [tanksMap, setTanksMap] = useState(new Map())
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [showBulkUpload, setShowBulkUpload] = useState(false)
 const [overviewItem, setOverviewItem] = useState(null)
 const [editItem, setEditItem] = useState(null)

 // Load barrel fill logs and tanks from DynamoDB
 useEffect(() => {
 if (userId) {
 loadTanks()
 loadBarrelFills()
 } else {
 const timer = setTimeout(() => {
 if (userId) {
 loadTanks()
 loadBarrelFills()
 } else {
 setError('You must be signed in to load barrel fill logs.')
 setLoading(false)
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadTanks = async () => {
 if (!userId) return
 try {
 setLoadingTanks(true)
 const tanks = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
 // Create a map of tank ID to tank name
 const map = new Map()
 tanks.forEach(tank => {
 if (tank.id && tank.name) {
 map.set(tank.id, tank.name)
 }
 })
 setTanksMap(map)
 } catch (err) {
 console.error('Error loading tanks:', err)
 } finally {
 setLoadingTanks(false)
 }
 }

 const loadBarrelFills = async () => {
 if (!userId) {
 setError('You must be signed in to load barrel fill logs.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 console.log('Loading barrel fill logs for userId:', userId)
 const items = await dynamoDBService.scanTable('barrel_fill_logs', userId).catch(() => [])
 
 console.log('Loaded barrel fill logs:', items.length)
 
 // Sort by timestamp (newest first)
 items.sort((a, b) => {
 const dateA = new Date(a.timestamp || a.createdAt || 0)
 const dateB = new Date(b.timestamp || b.createdAt || 0)
 return dateB - dateA
 })
 
 setBarrelFills(items)
 } catch (err) {
 console.error('Error loading barrel fill logs:', err)
 setError(err.message || 'Failed to load barrel fill logs')
 } finally {
 setLoading(false)
 }
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete barrel fill logs.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this barrel fill log entry?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('barrel_fill_logs', { id }, userId)
 loadBarrelFills()
 } catch (err) {
 console.error('Error deleting barrel fill log:', err)
 alert(`Failed to delete: ${err.message}`)
 }
 }

 const totalItems = barrelFills.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = barrelFills.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
 if (page >= 1 && page <= totalPages) {
 setCurrentPage(page)
 }
 }

 const handleItemsPerPageChange = (e) => {
 setItemsPerPage(Number(e.target.value))
 setCurrentPage(1)
 }

 const formatNumber = (num, decimals = 2) => {
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 const formatCurrency = (num) => {
 if (num === '' || num === null || num === undefined) return '$0.00'
 return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
 }

 const formatDate = (dateString) => {
 if (!dateString) return ''
 try {
 const date = new Date(dateString)
 return date.toLocaleString('en-US', {
 month: '2-digit',
 day: '2-digit',
 year: 'numeric',
 hour: 'numeric',
 minute: '2-digit',
 second: '2-digit',
 hour12: true
 })
 } catch {
 return dateString
 }
 }

 const handleOverview = (id) => {
 const item = barrelFills.find(f => f.id === id)
 if (item) setOverviewItem(item)
 }

 const handleEdit = (id) => {
 const item = barrelFills.find(f => f.id === id)
 if (item) setEditItem(item)
 }

 // Format barrel ID range
 const formatBarrelIdRange = (fill) => {
 const startBarrel = fill.startBarrelNumber || fill.barrelNumber || ''
 const qty = parseInt(fill.barrelQty || fill.qty || 1)
 
 if (qty === 1) {
 return startBarrel
 }
 
 const startNum = parseInt(startBarrel) || 0
 const endNum = startNum + qty - 1
 return `${startBarrel} to ${endNum}`
 }

 // Generate page numbers for pagination
 const getPageNumbers = () => {
 const pages = []
 const maxVisible = 8
 let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2))
 let endPage = Math.min(totalPages, startPage + maxVisible - 1)
 
 if (endPage - startPage < maxVisible - 1) {
 startPage = Math.max(1, endPage - maxVisible + 1)
 }

 if (startPage > 1) {
 pages.push(1)
 if (startPage > 2) pages.push('...')
 }

 for (let i = startPage; i <= endPage; i++) {
 pages.push(i)
 }

 if (endPage < totalPages) {
 if (endPage < totalPages - 1) pages.push('...')
 pages.push(totalPages)
 }

 return pages
 }

 return (
 <>
 <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
 {/* Header Section */}
 <div className="flex-shrink-0 flex items-center justify-between mb-4">
 <h1 className="page-header-title">Barrel Fill Logs</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('barrel-fills.csv', barrelFills)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
 Export CSV
</button>
<button onClick={() => setShowBulkUpload(true)} className="px-4 py-2 bg-accent-gold/10 border border-accent-gold/30 text-accent-gold rounded-card hover:bg-accent-gold/20 hover:border-accent-gold/50 transition-colors duration-150 font-semibold text-sm flex items-center gap-2">
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l4 4m0 0l4-4m-4 4V4" /></svg>
 Bulk Upload
</button>
 </div>
 </div>

 <div className="flex-1 flex flex-col bg-raised rounded-button border border-border overflow-hidden min-h-0">
 <div className="flex-1 overflow-auto">
 <table className="table-fixed w-full divide-y divide-border">
 <colgroup>
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[3%]" />
 <col className="w-[6%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 </colgroup>
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Fill Type</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Ts</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Notes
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
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Barrel</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Coop</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Type</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Qty</span>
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
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">OPG</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Save</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">PF</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">PC Start</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">PC End</span>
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
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">User</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 File
 </th>
 </tr>
 </thead>
 <tbody className="table-body">
 {loading ? (
 <tr>
 <td colSpan="20" className="px-4 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading barrel fill logs...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="20" className="px-4 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="20" className="px-4 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No barrel fill logs found. Create your first barrel fill!</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((fill) => {
 const fillType = fill.fillType || 'Standard'
 const timestamp = formatDate(fill.timestamp || fill.createdAt)
 const notes = fill.notes || ''
 const barrelIdRange = formatBarrelIdRange(fill)
 const spiritType = fill.internalSpiritType || fill.internalLotName || ''
 const barrelType = fill.barrelType || fill.barrelTypeName || ''
 const cooperageSize = formatNumber(fill.cooperageSize)
 const typeOfBarrels = fill.typeOfBarrels || fill.barrelTypeCategory || ''
 const qty = fill.barrelQty || fill.qty || ''
 const sourceTank = fill.sourceTankName || (fill.sourceTank && tanksMap.get(fill.sourceTank)) || fill.sourceTank || ''
 const totalOPG = formatNumber(fill.totalOPG || fill.totalAmountBarrelled)
 const save = formatNumber(fill.saveLbs || fill.saveH2O || 0)
 const pf = formatNumber(fill.pf || fill.truePFABV || fill.observedPFABV, 1)
 const pcStart = formatNumber(fill.tankPCStart || fill.startingAmount)
 const pcEnd = formatNumber(fill.tankPCEnd || fill.amountRemaining)
 const laborHours = formatNumber(fill.laborHours)
 const totalValue = formatCurrency(fill.totalValue)
 const userDisplay = fill.userEmail || fill.user || (fill.ownerId && fill.ownerId !== userId ? fill.ownerId : '') || ''
 
 return (
 <tr key={fill.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="flex gap-1">
 <button
 onClick={() => handleDelete(fill.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium"
 title="Delete"
 >
 D
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEdit(fill.id)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Edit"
 >
 E
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleOverview(fill.id)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Overview"
 >
 O
 </button>
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={fillType}>{fillType}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={timestamp}>
 {timestamp ? new Date(fill.timestamp || fill.createdAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={notes}>{notes || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={barrelIdRange}>{barrelIdRange || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={spiritType}>{spiritType || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={barrelType}>{barrelType || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={cooperageSize}>{cooperageSize || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={typeOfBarrels}>{typeOfBarrels || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={qty}>{qty || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={sourceTank}>{sourceTank || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalOPG}>{totalOPG || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={save}>{save || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pf}>{pf || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pcStart}>{pcStart || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={pcEnd}>{pcEnd || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={laborHours}>{laborHours || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalValue}>{totalValue || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={userDisplay}>{userDisplay || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <select className="bg-base border border-border rounded text-[10px] text-txt-secondary px-1 py-0.5 w-full focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20">
 <option>...</option>
 <option>Archive</option>
 <option>Download</option>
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
 <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border">
 <div className="flex items-center space-x-2 mb-2 sm:mb-0">
 {getPageNumbers().map((page, index) => (
 <button
 key={index}
 onClick={() => typeof page === 'number' && handlePageChange(page)}
 disabled={typeof page !== 'number'}
 className={`px-3 py-1 rounded transition-colors ${
 page === currentPage
 ? 'bg-accent-gold text-txt-inverse font-semibold'
 : typeof page === 'number'
 ? 'bg-raised text-txt-secondary hover:bg-overlay'
 : 'text-txt-muted cursor-default'
 } ${typeof page !== 'number' ? 'cursor-default' : ''}`}
 >
 {page}
 </button>
 ))}
 {currentPage < totalPages && (
 <button
 onClick={() => handlePageChange(currentPage + 1)}
 className="px-3 py-1 rounded bg-raised text-txt-secondary hover:bg-overlay transition-colors"
 >
 &gt;
 </button>
 )}
 </div>

 <div className="flex items-center space-x-4 text-txt-secondary mb-2 sm:mb-0">
 <span>
 Page <span className="font-semibold">{currentPage}</span> of <span className="font-semibold">{totalPages}</span>
 </span>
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

 <BulkUploadModal
 isOpen={showBulkUpload}
 onClose={() => setShowBulkUpload(false)}
 onUploadComplete={() => { setShowBulkUpload(false); loadBarrelFills() }}
 uploadConfig={barrelFillsConfig}
 />

 <OverviewModal
 isOpen={!!overviewItem}
 onClose={() => setOverviewItem(null)}
 item={overviewItem}
 config={barrelFillsConfig}
 />

 <EditModal
 isOpen={!!editItem}
 onClose={() => setEditItem(null)}
 item={editItem}
 config={barrelFillsConfig}
 onSaveComplete={() => { setEditItem(null); loadBarrelFills() }}
 />

 {/* Help Button - Bottom Right */}
 <div className="fixed bottom-6 right-6">
 <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center">
 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </button>
 </div>
 </div>
 </>
 )
}

export default BarrelFillLog
