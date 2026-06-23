import { useState, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { exportToCsv } from '../../utils/exportCsv'

const normalizeFermenterKey = (name) => (name || '').trim().toLowerCase()

function FermenterStatus() {
 const userId = useUserId()
 const location = useLocation()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [fermenters, setFermenters] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 const loadFermenterStatus = useCallback(async () => {
 if (!userId) {
 setError('You must be signed in to load fermenter status.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 console.log('Loading fermenter status for userId:', userId)
 
 // Load fermenters and active fermentation cooks
 const [fermenterList, fermentationCooks] = await Promise.all([
 dynamoDBService.scanTable('fermenters', userId).catch(() => []),
 dynamoDBService.scanTable('fermentation_cooks', userId).catch(() => [])
 ])
 
 console.log('Loaded fermenters:', fermenterList.length, 'fermenters and', fermentationCooks.length, 'cooks')
 
 const isActiveCook = (cook) => {
  const status = (cook.status || 'active').toLowerCase()
  return status !== 'completed' && status !== 'scrapped' && status !== 'cancelled'
 }

 // Map normalized fermenter name -> most recent active cook
 const activeCooksByFermenter = {}
 const assignCookToFermenter = (fermenterName, cook) => {
  const key = normalizeFermenterKey(fermenterName)
  if (!key || !isActiveCook(cook)) return
  const cookDate = new Date(cook.timestamp || cook.createdAt || 0)
  const existing = activeCooksByFermenter[key]
  if (!existing || cookDate > new Date(existing.timestamp || existing.createdAt || 0)) {
   activeCooksByFermenter[key] = cook
  }
 }

 fermentationCooks.forEach(cook => {
  if (cook.fermenter) {
   cook.fermenter.split(',').map(s => s.trim()).filter(Boolean).forEach(name => assignCookToFermenter(name, cook))
  }
  if (cook.fermenterAllocations?.length) {
   cook.fermenterAllocations
    .filter(a => a.enabled !== false)
    .forEach(a => assignCookToFermenter(a.fermenter || a.fermenterName, cook))
  }
  if (cook.fermenterName) {
   assignCookToFermenter(cook.fermenterName, cook)
  }
 })

 const buildStatusRow = (fermenterId, fermenterName, activeCook) => {
 
 // Calculate days and hours from cook date
 let totalDays = 0
 let totalHours = 0
 let cookDate = ''
 
 if (activeCook) {
 const cookTimestamp = activeCook.timestamp || activeCook.createdAt
 if (cookTimestamp) {
 const cookDateObj = new Date(cookTimestamp)
 const now = new Date()
 const diffMs = now - cookDateObj
 totalDays = diffMs / (1000 * 60 * 60 * 24)
 totalHours = diffMs / (1000 * 60 * 60)
 
 // Format cook date as MM-DD-YYYY HH:MM:SS AM/PM
 cookDate = cookDateObj.toLocaleString('en-US', {
 month: '2-digit',
 day: '2-digit',
 year: 'numeric',
 hour: 'numeric',
 minute: '2-digit',
 second: '2-digit',
 hour12: true
 })
 }
 }
 
 // Get fill gallons from fermenter allocation or cook
 let fillGal = 0
 if (activeCook) {
 if (activeCook.fermenterAllocations && activeCook.fermenterAllocations.length > 0) {
 const allocation = activeCook.fermenterAllocations.find(a =>
  normalizeFermenterKey(a.fermenter || a.fermenterName) === normalizeFermenterKey(fermenterName)
 )
 if (allocation) {
 fillGal = parseFloat(allocation.volume || allocation.fillGallons || 0)
 }
 } else {
 fillGal = parseFloat(activeCook.totalBatchSize || activeCook.fillGallons || activeCook.totalVolume || 0)
 }
 }

 return {
  id: fermenterId,
  fermenterName,
  currentMashBill: activeCook?.mashBillName || activeCook?.mashBill || 'Empty',
  fillGal,
  cookNo: activeCook?.cookNumber || activeCook?.cookNo || '',
  internalLotName: activeCook?.lotName || activeCook?.internalLotName || '',
  totalDays,
  cookDate: cookDate || (activeCook ? '12-31-0000 7:03:58 PM' : ''),
  totalHours,
  appAtte: activeCook?.apparentAttenuation || activeCook?.appAtte || '',
  totalValue: activeCook?.totalValue || '',
 }
 }

 // Combine fermenters from settings with their active cook status
 const fermenterStatusList = fermenterList.map(fermenter => {
  const fermenterName = fermenter.name || fermenter.id || ''
  const activeCook = activeCooksByFermenter[normalizeFermenterKey(fermenterName)]
  return buildStatusRow(fermenter.id, fermenterName, activeCook)
 })

 // Include active cooks on fermenters not yet in settings (e.g. default F1–F8)
 const knownKeys = new Set(fermenterStatusList.map(f => normalizeFermenterKey(f.fermenterName)))
 for (const [key, cook] of Object.entries(activeCooksByFermenter)) {
  if (!knownKeys.has(key)) {
   const displayName =
    cook.fermenterAllocations?.[0]?.fermenter ||
    cook.fermenter?.split(',')[0]?.trim() ||
    cook.fermenterName ||
    key
   fermenterStatusList.push(buildStatusRow(cook.id || key, displayName, cook))
  }
 }

 // Sort by fermenter name
 fermenterStatusList.sort((a, b) => {
 return (a.fermenterName || '').localeCompare(b.fermenterName || '')
 })
 
 setFermenters(fermenterStatusList)
 } catch (err) {
 console.error('Error loading fermenter status:', err)
 setError(err.message || 'Failed to load fermenter status')
 } finally {
 setLoading(false)
 }
 }, [userId])

 // Load fermenter status from DynamoDB
 useEffect(() => {
 if (userId) {
 loadFermenterStatus()
 } else {
 const timer = setTimeout(() => {
 if (userId) {
 loadFermenterStatus()
 } else {
 setError('You must be signed in to load fermenter status.')
 setLoading(false)
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId, loadFermenterStatus, location.key, location.state?.refresh])

 const totalItems = fermenters.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = fermenters.slice(startIndex, endIndex)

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
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num
 }

 return (
 <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
 <div className="flex-shrink-0 flex items-center justify-between mb-4">
 <h1 className="page-header-title">Fermenter Status</h1>
 <div className="flex gap-3">
<button onClick={() => exportToCsv('fermenter-status.csv', fermenters)} className="px-4 py-2 bg-raised border border-border text-txt-secondary rounded hover:bg-raised transition-smooth font-medium btn-export-csv">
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
 <col className="w-[11%]" />
 <col className="w-[13%]" />
 <col className="w-[7%]" />
 <col className="w-[7%]" />
 <col className="w-[11%]" />
 <col className="w-[6%]" />
 <col className="w-[13%]" />
 <col className="w-[7%]" />
 <col className="w-[7%]" />
 <col className="w-[10%]" />
 </colgroup>
 <thead className="table-head">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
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
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center justify-end gap-0.5">
 <span className="truncate">Days</span>
 <svg className="h-3 w-3 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
 </svg>
 </div>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <div className="flex items-center gap-0.5">
 <span className="truncate">Cook Dt</span>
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
 <span className="truncate">App %</span>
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
 <td colSpan="11" className="px-4 py-12 text-center">
 <div className="text-txt-muted">Loading fermenter status...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="11" className="px-4 py-12 text-center">
 <div className="text-red-400">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="11" className="px-4 py-12 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="p-4 rounded-full bg-raised mb-4">
 <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
 </svg>
 </div>
 <p className="text-txt-muted text-lg font-medium">No fermenter status found.</p>
 </div>
 </td>
 </tr>
 ) : (
 currentItems.map((fermenter) => {
 const fermenterName = fermenter.fermenterName || ''
 const mashBill = fermenter.currentMashBill || 'Empty'
 const fillGal = fermenter.fillGal > 0 ? formatNumber(fermenter.fillGal) : '0.00'
 const cookNo = fermenter.cookNo || ''
 const lotName = fermenter.internalLotName || ''
 const totalDays = fermenter.totalDays > 0 ? formatNumber(fermenter.totalDays) : '0.00'
 const cookDate = fermenter.cookDate || (fermenter.currentMashBill !== 'Empty' ? '12-31-0000 7:03:58 PM' : '')
 const totalHours = fermenter.totalHours > 0 ? formatNumber(fermenter.totalHours, 1) : '0.0'
 const appAtte = fermenter.appAtte || ''
 const totalValue = fermenter.totalValue ? formatCurrency(fermenter.totalValue) : ''
 
 return (
 <tr key={fermenter.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 {/* Commands column - empty for now */}
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight font-medium">
 <div className="truncate" title={fermenterName}>{fermenterName || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={mashBill}>{mashBill}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={fillGal}>{fillGal}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={cookNo}>{cookNo || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotName}>{lotName || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalDays}>{totalDays}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={cookDate}>{cookDate || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalHours}>{totalHours}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={appAtte}>{appAtte || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalValue}>{totalValue || '—'}</div>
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

export default FermenterStatus
