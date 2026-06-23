import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { useAuth } from '@gdnaio/cognito-auth'
import BulkUploadModal from '../../components/BulkUploadModal'
import { tibOutgoingConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function TIBOutLog() {
 const navigate = useNavigate()
 const userId = useUserId()
 const { user: authUser } = useAuth()
 const [itemsPerPage, setItemsPerPage] = useState(50)
 const [currentPage, setCurrentPage] = useState(1)
 const [tibOutLogs, setTibOutLogs] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const [showBulkUpload, setShowBulkUpload] = useState(false)
 const [overviewItem, setOverviewItem] = useState(null)
 const [editItem, setEditItem] = useState(null)

 // Load TIB Out logs from DynamoDB
 useEffect(() => {
  if (userId) {
   loadLogs()
  } else {
   // Wait a bit if userId is not available yet
   const timer = setTimeout(() => {
    if (userId) {
     loadLogs()
    } else {
     setLoading(false)
     setError('You must be signed in to load TIB Out logs.')
    }
   }, 500)
   return () => clearTimeout(timer)
  }
 }, [userId])

 const loadLogs = async () => {
  if (!userId) {
   setError('You must be signed in to load TIB Out logs.')
   setLoading(false)
   return
  }
  try {
   setLoading(true)
   setError(null)
   // Load from tib_out_logs table
   const items = await dynamoDBService.scanTable('tib_out_logs', userId).catch(() => [])
   // Sort by timestamp (newest first)
   items.sort((a, b) => {
    const dateA = new Date(a.timestamp || a.transactionDate || a.createdAt || 0)
    const dateB = new Date(b.timestamp || b.transactionDate || b.createdAt || 0)
    return dateB - dateA
   })
   setTibOutLogs(items)
  } catch (err) {
   console.error('Error loading TIB Out logs:', err)
   setError(err.message)
   setTibOutLogs([])
  } finally {
   setLoading(false)
  }
 }

 const totalItems = tibOutLogs.length
 const totalPages = Math.ceil(totalItems / itemsPerPage)
 const startIndex = (currentPage - 1) * itemsPerPage
 const endIndex = startIndex + itemsPerPage
 const currentItems = tibOutLogs.slice(startIndex, endIndex)

 const handlePageChange = (page) => {
  if (page >= 1 && page <= totalPages) {
   setCurrentPage(page)
  }
 }

 const handleItemsPerPageChange = (e) => {
  setItemsPerPage(Number(e.target.value))
  setCurrentPage(1)
 }

 const handleOverview = (item) => {
  if (item) setOverviewItem(item)
 }

 const handleEditItem = (item) => {
  if (item) setEditItem(item)
 }

 const handleDelete = async (id) => {
  if (!userId) {
   alert('You must be signed in to delete TIB Out logs.')
   return
  }
  if (!window.confirm('Are you sure you want to delete this TIB Out log entry?')) {
   return
  }
  try {
   await dynamoDBService.deleteItem('tib_out_logs', { id }, userId)
   loadLogs()
  } catch (err) {
   console.error('Error deleting TIB Out log:', err)
   alert(`Failed to delete TIB Out log: ${err.message}`)
  }
 }

 const formatNumber = (num, decimals = 2) => {
  if (num === '' || num === null || num === undefined) return ''
  return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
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
  // If it's a UUID (database ID), hide it - check for UUID pattern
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

 const formatDate = (dateString) => {
  if (!dateString) return '—'
  try {
   const date = new Date(dateString)
   if (isNaN(date.getTime())) return dateString
   return date.toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
   })
  } catch (err) {
   return dateString
  }
 }

 const getTibOutNumber = (log) => {
  return log.tibOutNumber || log.id?.substring(0, 6) || '—'
 }

 const getDSPName = (log) => {
  // Try to get DSP name from various possible fields
  if (log.dspName) return log.dspName
  if (log.dspShippingLocation && typeof log.dspShippingLocation === 'string' && log.dspShippingLocation.includes('@')) {
   // If it's an email, return as is
   return log.dspShippingLocation
  }
  return '—'
 }

 const getDSPNumber = (log) => {
  return log.dspNumber || log.dspNo || '—'
 }

 const getInternalSpiritType = (log) => {
  if (log.type === 'Finished Product TIB Out') {
   // For finished products, might not have spirit type
   return '—'
  }
  return log.internalSpiritTypeName || log.internalSpiritType || log.tankData?.internalSpiritType || '—'
 }

 const getTotalPG = (log) => {
  if (log.totalPG !== undefined) return log.totalPG
  if (log.tankData?.currentPG) return log.tankData.currentPG
  if (log.selectedTanks && Array.isArray(log.selectedTanks)) {
   return log.selectedTanks.reduce((sum, tank) => sum + (tank.currentPG || 0), 0)
  }
  return 0
 }

 const getTotalWG = (log) => {
  if (log.totalWG !== undefined) return log.totalWG
  if (log.tankData?.currentWG) return log.tankData.currentWG
  return 0
 }

 const getDestAccount = (log) => {
  if (log.destAccount) return log.destAccount
  if (log.tankData?.account) return log.tankData.account
  if (log.selectedTanks && Array.isArray(log.selectedTanks) && log.selectedTanks.length > 0) {
   return log.selectedTanks[0].account || '—'
  }
  return '—'
 }

 return (
  <>
  <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
   {/* Header Section */}
   <div className="flex-shrink-0 mb-4">
    <div className="flex items-center justify-between mb-4">
     <h1 className="page-header-title">TIB Outgoing Log</h1>
     <div className="flex gap-3">
<button onClick={() => exportToCsv('tib-out-logs.csv', tibOutLogs)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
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
   <div className="flex-1 flex flex-col bg-raised rounded-button border border-border min-h-0">
    <div className="flex-1 overflow-auto">
     <table className="table-fixed w-full">
      <colgroup>
       <col style={{ width: '6%' }} />
       <col style={{ width: '3%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '4%' }} />
       <col style={{ width: '7%' }} />
       <col style={{ width: '7%' }} />
       <col style={{ width: '4%' }} />
       <col style={{ width: '10%' }} />
       <col style={{ width: '6%' }} />
       <col style={{ width: '3%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '4%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '6%' }} />
       <col style={{ width: '5%' }} />
       <col style={{ width: '5%' }} />
      </colgroup>
      <thead className="bg-raised sticky top-0 z-10">
       <tr>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Commands</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Id</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">TIB Out N...</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Type</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Timestamp</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Internal Spirit Ty...</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Desc.</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">DSP Name</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">DSP No.</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Ref.</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Container</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Dest. Acc.</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Total PG</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Total WG</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">pf</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">AWP</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-right">Tax D...</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">User</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">File Archive</th>
        <th className="px-1.5 py-1.5 text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight text-left">Form ID...</th>
       </tr>
      </thead>
      <tbody className="bg-base divide-y divide-border-subtle">
       {loading ? (
        <tr>
         <td colSpan={20} className="px-4 py-8 text-center text-txt-muted">
          Loading...
         </td>
        </tr>
       ) : error ? (
        <tr>
         <td colSpan={20} className="px-4 py-8 text-center text-red-400">
          Error: {error}
         </td>
        </tr>
       ) : currentItems.length === 0 ? (
        <tr>
         <td colSpan={20} className="px-4 py-8 text-center text-txt-muted">
          No TIB Out log entries found.
         </td>
        </tr>
       ) : (
        currentItems.map((log, index) => (
         <tr key={log.id} className="hover:bg-raised/30">
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left">
           <div className="flex gap-1">
            <button onClick={() => handleDelete(log.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
            <span className="text-txt-muted">|</span>
            <button onClick={() => handleEditItem(log)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
            <span className="text-txt-muted">|</span>
            <button onClick={() => handleOverview(log)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
           </div>
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left">
           {startIndex + index + 1}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getTibOutNumber(log)}>
           {getTibOutNumber(log)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={log.type || 'TIB'}>
           {log.type || 'TIB'}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={formatDate(log.timestamp || log.transactionDate || log.createdAt)}>
           {formatDate(log.timestamp || log.transactionDate || log.createdAt)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getInternalSpiritType(log)}>
           {getInternalSpiritType(log)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={log.description || ''}>
           {log.description || '—'}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getDSPName(log)}>
           {getDSPName(log)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getDSPNumber(log)}>
           {getDSPNumber(log)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={log.refNumber || log.wglRefNumber || ''}>
           {log.refNumber || log.wglRefNumber || '—'}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={log.conveyance || log.container || ''}>
           {log.conveyance || log.container || '—'}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getDestAccount(log)}>
           {getDestAccount(log)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
           {formatNumber(getTotalPG(log), 2)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
           {formatNumber(getTotalWG(log), 2)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
           {log.pf || log.tankData?.currentPF ? formatNumber(log.pf || log.tankData.currentPF, 1) : '—'}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
           {formatCurrency(log.awp || 0)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-right">
           {formatCurrency(log.taxDue || 0)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={getUserDisplay(log.user || log.userEmail || log.ownerId)}>
           {getUserDisplay(log.user || log.userEmail || log.ownerId)}
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left">
           <select className="bg-raised border border-border rounded text-txt-primary text-[10px] px-1 py-0.5 w-full focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20">
            <option value="">Select Option</option>
            <option value="archive">Archive</option>
            <option value="view">View</option>
           </select>
          </td>
          <td className="px-1.5 py-1.5 text-[11px] text-txt-primary leading-tight text-left truncate" title={log.formId || ''}>
           {log.formId || '—'}
          </td>
         </tr>
        ))
       )}
      </tbody>
     </table>
    </div>
   </div>

   {/* Pagination Footer */}
   <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between p-4 bg-raised border-t border-border mt-4 rounded-button">
    <div className="flex items-center space-x-2 mb-2 sm:mb-0">
     <button
      onClick={() => handlePageChange(1)}
      disabled={currentPage === 1}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      ««
     </button>
     <button
      onClick={() => handlePageChange(currentPage - 1)}
      disabled={currentPage === 1}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      «
     </button>
     <span className="text-txt-secondary">
      <button
       onClick={() => handlePageChange(currentPage - 1)}
       disabled={currentPage === 1}
       className="px-2 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
      >
       &lt;
      </button>
      {' '}
      <input
       type="number"
       value={currentPage}
       onChange={(e) => handlePageChange(Number(e.target.value))}
       className="w-12 text-center bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 mx-1"
      />
      {' '}
      <button
       onClick={() => handlePageChange(currentPage + 1)}
       disabled={currentPage === totalPages}
       className="px-2 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
      >
       &gt;
      </button>
     </span>
     <button
      onClick={() => handlePageChange(currentPage + 1)}
      disabled={currentPage === totalPages}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      »
     </button>
     <button
      onClick={() => handlePageChange(totalPages)}
      disabled={currentPage === totalPages}
      className="px-3 py-1 rounded bg-base text-txt-secondary hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
     >
      »»
     </button>
    </div>

    <div className="flex items-center space-x-2 text-txt-secondary">
     <span>Items per page:</span>
     <select
      value={itemsPerPage}
      onChange={handleItemsPerPageChange}
      className="bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
     >
      <option value="10">10</option>
      <option value="25">25</option>
      <option value="50">50</option>
      <option value="100">100</option>
     </select>
    </div>
   </div>

   {/* Help Button - Bottom Right */}
   <div className="fixed bottom-6 right-6">
    <button className="w-14 h-14 bg-surface text-txt-primary rounded-full transition-colors duration-150 flex items-center justify-center hover:bg-raised">
     <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
     </svg>
    </button>
   </div>
  </div>

 <BulkUploadModal
  isOpen={showBulkUpload}
  onClose={() => setShowBulkUpload(false)}
  onUploadComplete={() => { setShowBulkUpload(false); loadLogs() }}
  uploadConfig={tibOutgoingConfig}
 />
 <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={tibOutgoingConfig} />
 <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={tibOutgoingConfig} onSaveComplete={() => { setEditItem(null); loadLogs() }} />
 </>
 )
}

export default TIBOutLog
