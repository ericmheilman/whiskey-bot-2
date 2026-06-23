import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import { exportToCsv } from '../../utils/exportCsv'

function CompletedDumps() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [dumps, setDumps] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load completed dumps from DynamoDB
 useEffect(() => {
 if (userId) {
 loadDumps()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadDumps()
 } else {
 setLoading(false)
 setError('You must be signed in to load dumps.')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadDumps = async () => {
 if (!userId) {
 setError('You must be signed in to load dumps.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 // Load from barrel_dumps table and filter for completed status
 const items = await dynamoDBService.scanTable('barrel_dumps', userId).catch(() => [])
 // Filter for completed status
 const completedItems = items.filter(item => 
 item.status && (item.status.toLowerCase() === 'completed' || item.status.toLowerCase() === 'done')
 )
 // Sort by timestamp (newest first)
 completedItems.sort((a, b) => {
 const dateA = new Date(a.timestamp || a.dateEntered || 0)
 const dateB = new Date(b.timestamp || b.dateEntered || 0)
 return dateB - dateA
 })
 setDumps(completedItems)
 } catch (err) {
 console.error('Error loading completed dumps:', err)
 setError(err.message)
 setDumps([])
 } finally {
 setLoading(false)
 }
 }

 const totalItems = dumps.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = dumps.slice(startIndex, endIndex)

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
 loadDumps()
 }

 const handleDetails = (dump) => {
 // TODO: Implement details view
 console.log('View details for dump:', dump)
 }

 const handleDelete = async (id) => {
 if (!userId) {
 alert('You must be signed in to delete dumps.')
 return
 }
 if (!window.confirm('Are you sure you want to delete this dump?')) {
 return
 }
 try {
 await dynamoDBService.deleteItem('barrel_dumps', { id }, userId)
 loadDumps()
 } catch (err) {
 console.error('Error deleting dump:', err)
 alert(`Failed to delete dump: ${err.message}`)
 }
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

 // Format age at dump
 const formatAgeAtDump = (dump) => {
  if (!dump.ageAtDump) return '—'
  const age = dump.ageAtDump
  if (typeof age === 'string') return age
  // If it's a number (days), convert to years and days
  if (typeof age === 'number') {
   const years = Math.floor(age / 365)
   const days = age % 365
   return `${years} yrs ${days} days`
  }
  return '—'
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
 Barrel Dump Logs
 </h1>
 <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('completed-dumps.csv', dumps)} className="px-5 py-2.5 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/20 hover:border-gray-600 transition-colors duration-150 font-bold btn-export-csv">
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
 <col className="w-[4%]" />
 <col className="w-[4%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[8%]" />
 <col className="w-[7%]" />
 <col className="w-[4%]" />
 <col className="w-[6%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[6%]" />
 <col className="w-[7%]" />
 <col className="w-[5%]" />
 <col className="w-[5%]" />
 <col className="w-[6%]" />
 </colgroup>
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 Cmd
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Type</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Age</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Ts</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Spirit</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Qty</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">To Acct</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Target</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">GPG</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">RPG</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Loss PG</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">% Loss</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Lot</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">User</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Labor H</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight cursor-pointer hover:text-accent-gold transition-colors">
 <span className="truncate">Value</span>
 </th>
 <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
 <span className="truncate">File</span>
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="18" className="px-6 py-12 text-center">
 <div className="text-txt-muted text-sm">Loading dump logs...</div>
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="18" className="px-6 py-12 text-center">
 <div className="text-red-400 text-sm">Error: {error}</div>
 </td>
 </tr>
 ) : currentItems.length === 0 ? (
 <tr>
 <td colSpan="18" className="px-6 py-12 text-center">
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
 currentItems.map((dump) => {
 const dumpType = dump.dumpType || dump.type || 'Standard Dump'
 const ageAtDump = formatAgeAtDump(dump)
 const timestamp = dump.timestamp || dump.dateScheduled || dump.dateEntered || ''
 const timestampDisplay = timestamp ? new Date(timestamp).toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }) : '—'
 const spiritType = dump.internalSpiritType || dump.spiritType || '—'
 const qty = dump.qty || dump.quantity || '—'
 const toAccount = dump.toAccount || dump.account || '—'
 const targetTank = dump.targetTank || dump.tank || '—'
 const totalGPG = formatNumber(dump.totalGPG || dump.gpg || '')
 const totalRPG = formatNumber(dump.totalRPG || dump.rpg || '')
 const totalLoss = formatNumber(dump.totalLossPG || dump.lossPG || '')
 const percentLoss = dump.percentLoss || dump.percentLossPG || dump.lossPercent || ''
 const percentLossDisplay = percentLoss ? `${formatNumber(percentLoss)}%` : '—'
 const lotName = dump.lotName || dump.lot || '—'
 const user = getUserDisplay(dump.user || dump.userEmail || dump.ownerId)
 const laborHours = formatCurrency(dump.laborHours || dump.labor || 0)
 const value = formatCurrency(dump.value || dump.totalValue || 0)

 return (
 <tr key={dump.id} className="hover:bg-raised/50 transition-colors">
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="flex items-center gap-1">
 <button
 onClick={() => handleDetails(dump)}
 className="text-accent-gold hover:text-accent-gold-light transition-colors"
 title="Details"
 >
 D
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDelete(dump.id)}
 className="text-red-400 hover:text-red-300 transition-colors"
 title="Delete"
 >
 X
 </button>
 </div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={dumpType}>{dumpType}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={ageAtDump}>{ageAtDump}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={timestamp}>{timestampDisplay}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={spiritType}>{spiritType}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={qty}>{qty}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={toAccount}>{toAccount}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={targetTank}>{targetTank}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalGPG}>{totalGPG || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalRPG}>{totalRPG || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={totalLoss}>{totalLoss || '—'}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={percentLossDisplay}>{percentLossDisplay}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={lotName}>{lotName}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
 <div className="truncate" title={user}>{user}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={laborHours}>{laborHours}</div>
 </td>
 <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
 <div className="truncate text-right" title={value}>{value}</div>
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
 <select
 value={itemsPerPage}
 onChange={handleItemsPerPageChange}
 className="ml-4 bg-raised border border-border rounded-button text-txt-primary py-1.5 px-3 cursor-pointer"
 >
 <option value="25">25</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 <span className="text-txt-secondary ml-2">items per page</span>
 </div>

 <div className="flex items-center gap-3 mb-4 sm:mb-0">
 {totalItems === 0 ? (
 '0 - 0 of 0 items'
 ) : (
 <span>
 <span className="font-semibold text-accent-gold">{startIndex + 1}</span> - <span className="font-semibold text-accent-gold">{Math.min(endIndex, totalItems)}</span> of <span className="font-semibold text-accent-gold">{totalItems}</span> items
 </span>
 )}
 <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium">
 Help
 </button>
 </div>
 </div>
 </div>
 </div>
 )
}

export default CompletedDumps
