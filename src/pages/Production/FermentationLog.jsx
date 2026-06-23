import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import BulkUploadModal from '../../components/BulkUploadModal'
import { cooksConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function FermentationLog() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 const { user } = useAuth()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [fermentationLogs, setFermentationLogs] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const [showBulkUpload, setShowBulkUpload] = useState(false)
 const [overviewItem, setOverviewItem] = useState(null)
 const [editItem, setEditItem] = useState(null)

 const loadFermentationLogs = useCallback(async () => {
 if (!userId) {
 setError('You must be signed in to load fermentation logs.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 console.log('Loading fermentation logs for userId:', userId)
 // Load from both fermentation_logs and fermentation_cooks tables
 const [logs, cooks] = await Promise.all([
 dynamoDBService.scanTable('fermentation_logs', userId).catch(() => []),
 dynamoDBService.scanTable('fermentation_cooks', userId).catch(() => [])
 ])
 
 console.log('Loaded fermentation logs:', logs.length, 'logs and', cooks.length, 'cooks')
 
 // Merge tables and dedupe by id (same cook may exist in both)
 const byId = new Map()
 for (const item of [...logs, ...cooks]) {
  if (item?.id) byId.set(item.id, item)
 }
 const allLogs = Array.from(byId.values()).sort((a, b) => {
 const dateA = new Date(a.timestamp || a.createdAt || 0)
 const dateB = new Date(b.timestamp || b.createdAt || 0)
 return dateB - dateA
 })
 
 setFermentationLogs(allLogs)
 } catch (err) {
 console.error('Error loading fermentation logs:', err)
 console.error('Error details:', {
 message: err.message,
 name: err.name
 })
 setError(err.message || 'Failed to load fermentation logs')
 } finally {
 setLoading(false)
 }
 }, [userId])

 // Load fermentation logs from DynamoDB
 useEffect(() => {
 if (userId) {
 loadFermentationLogs()
 } else {
 const timer = setTimeout(() => {
 if (userId) {
 loadFermentationLogs()
 } else {
 setError('You must be signed in to load fermentation logs.')
 setLoading(false)
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId, loadFermentationLogs, location.key, location.state?.refresh])

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete fermentation logs.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this fermentation log entry?')) {
 return
 }
 try {
 // Try to delete from both tables (it might be in either)
 try {
 await dynamoDBService.deleteItem('fermentation_logs', { id }, userId)
 } catch (err) {
 // If not found in logs, try cooks table
 await dynamoDBService.deleteItem('fermentation_cooks', { id }, userId)
 }
 loadFermentationLogs()
 } catch (err) {
 console.error('Error deleting fermentation log:', err)
 alert(`Failed to delete: ${err.message}`)
 }
 }

 // Use only DynamoDB data
 const displayLogs = fermentationLogs
 const totalItems = displayLogs.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = displayLogs.slice(startIndex, endIndex)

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
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : num
 }

 const formatCurrency = (num) => {
 if (num === '' || num === null || num === undefined) return '$0.00'
 return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
 }

 const getUserEmail = (logUser, logOwnerId) => {
 // First check if there's a userEmail field
 if (logUser && typeof logUser === 'string' && logUser.includes('@')) {
 return logUser
 }
 // If user/ownerId matches current user, show current user's email
 if ((logUser === userId || logOwnerId === userId) && user?.email) {
 return user.email
 }
 // If it's a user ID (UUID format), don't show it - return empty or a placeholder
 if (logUser && typeof logUser === 'string' && logUser.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
 return '' // Don't show UUIDs
 }
 // Return the user value if it's not a UUID (might be an email or name)
 return logUser || ''
 }

 const handleOverview = (id) => {
 const item = fermentationLogs.find(f => f.id === id)
 if (item) setOverviewItem(item)
 }

 const handleEditItem = (id) => {
 const item = fermentationLogs.find(f => f.id === id)
 if (item) setEditItem(item)
 }

 // Generate page numbers for pagination
 const getPageNumbers = () => {
 const pages = []
 const maxVisible = 10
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
 <div className="flex-shrink-0 flex items-center justify-between mb-4">
 <h1 className="page-header-title">Fermentation Log</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('fermentation-log.csv', fermentationLogs)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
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
 <col className="w-[8%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[4%]" />
 <col className="w-[6%]" />
 <col className="w-[5%]" />
 <col className="w-[6%]" />
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[6%]" />
 <col className="w-[8%]" />
 <col className="w-[4%]" />
 <col className="w-[8%]" />
 </colgroup>
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Ts</span>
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
 <span className="truncate">Lot</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Ferm</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Mash</span>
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
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Strip Dt</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Days</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Hrs</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">SG</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Pot %</span>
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
 Obs
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 File
 </th>
 </tr>
 </thead>
 <tbody className="table-body">
 {loading ? (
 <tr>
 <td colSpan="17" className="px-4 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading fermentation logs...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="17" className="px-4 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="17" className="px-4 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No fermentation logs found. Create your first cook!</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((log) => {
 const timestamp = log.timestamp || log.createdAt || ''
 const cookNumber = log.cookNumber || ''
 const lotName = log.lotName || ''
 const fermenter = log.fermenter || (log.fermenterAllocations && log.fermenterAllocations.length > 0 ? log.fermenterAllocations.map(f => f.fermenter).join(', ') : '')
 const mashBill = log.mashBill || log.mashBillName || ''
 const gal = formatNumber(log.gal || log.totalBatchSize || log.totalVolume)
 const strippedDate = log.strippedDate || ''
 const totalDays = formatNumber(log.totalDays)
 const totalHours = formatNumber(log.totalHours)
 const startSG = log.startSG || log.startingSG || ''
 const potential = log.potential1 || log.potential2 || ''
 const laborHours = formatNumber(log.laborHours)
 const totalValue = formatCurrency(log.totalValue)
 const userDisplay = getUserEmail(log.userEmail || log.user, log.ownerId)
 const obs = log.obs || ''
 
 return (
 <tr key={log.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="flex gap-1">
 <button
 onClick={() => handleDelete(log.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium"
 title="Delete"
 >
 D
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleEditItem(log.id)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Edit"
 >
 E
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleOverview(log.id)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium"
 title="Overview"
 >
 O
 </button>
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={timestamp}>
 {timestamp ? new Date(timestamp).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={cookNumber}>{cookNumber || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotName}>{lotName || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={fermenter}>{fermenter || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={mashBill}>{mashBill || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={gal}>{gal || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={strippedDate}>{strippedDate || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalDays}>{totalDays || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalHours}>{totalHours || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={startSG}>{startSG || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={potential}>{potential || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={laborHours}>{laborHours || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalValue}>{totalValue}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={userDisplay}>{userDisplay || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 {obs ? (
 <svg className="w-4 h-4 text-accent-gold cursor-pointer" fill="none" viewBox="0 0 24 24" stroke="currentColor" title={obs}>
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
 </svg>
 ) : (
 <span className="text-txt-muted">—</span>
 )}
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
 </div>

 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadFermentationLogs() }}
  uploadConfig={cooksConfig}
 />

 <OverviewModal
  isOpen={!!overviewItem}
  onClose={() => setOverviewItem(null)}
  item={overviewItem}
  config={cooksConfig}
 />

 <EditModal
  isOpen={!!editItem}
  onClose={() => setEditItem(null)}
  item={editItem}
  config={cooksConfig}
  onSaveComplete={() => { setEditItem(null); loadFermentationLogs() }}
 />
 </>
 )
}

export default FermentationLog
