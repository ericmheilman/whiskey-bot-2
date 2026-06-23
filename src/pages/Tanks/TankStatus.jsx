import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import BulkUploadModal from '../../components/BulkUploadModal'
import { tankStatusConfig } from '../../config/bulkUploadConfigs'
import { exportToCsv } from '../../utils/exportCsv'
import OverviewModal from '../../components/OverviewModal'
import EditModal from '../../components/EditModal'

function TankStatus() {
  const userId = useUserId()
  const [itemsPerPage, setItemsPerPage] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [tankStatuses, setTankStatuses] = useState([])
  const [tanks, setTanks] = useState([])
  const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [overviewItem, setOverviewItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  // Load tank statuses, tanks, and internal spirit types from DynamoDB
  useEffect(() => {
    if (userId) {
      loadTankStatuses()
      loadTanks()
      loadInternalSpiritTypes()
    } else {
      const timer = setTimeout(() => {
        if (userId) {
          loadTankStatuses()
          loadTanks()
          loadInternalSpiritTypes()
        } else {
          setLoading(false)
          setError('You must be signed in to load tank status.')
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [userId])

  const loadTanks = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
      setTanks(items)
    } catch (err) {
      console.error('Error loading tanks:', err)
    }
  }

  const loadInternalSpiritTypes = async () => {
    if (!userId) return
    try {
      const items = await dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => [])
      setInternalSpiritTypes(items)
    } catch (err) {
      console.error('Error loading internal spirit types:', err)
    }
  }

  const loadTankStatuses = async () => {
    if (!userId) {
      setError('You must be signed in to load tank status.')
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      // Load tank statuses - could be from tank_status table
      const items = await dynamoDBService.scanTable('tank_status', userId).catch(() => [])
      // If no tank_status table, try loading from tanks and creating status entries
      if (items.length === 0) {
        const tankList = await dynamoDBService.scanTable('tanks', userId).catch(() => [])
        // Create status entries from tanks
        const statusItems = tankList.map(tank => ({
          id: tank.id,
          tankId: tank.id,
          tankName: tank.name || '',
          account: tank.account || 'Empty',
          internalSpiritType: tank.internalSpiritType || '',
          subType: tank.subType || '',
          weightGallons: tank.weightGallons || 0,
          proofGallons: tank.proofGallons || 0,
          pureGallons: tank.pureGallons || 0,
          percentFull: tank.percentFull || 0,
          netWeight: tank.netWeight || 0,
          anticipatedUse: tank.anticipatedUse || '',
          estCases: tank.estCases || 0,
          date: tank.date || tank.updatedAt || tank.createdAt,
          ageOfSpirits: tank.ageOfSpirits || '',
          lastDumpedBblNo: tank.lastDumpedBblNo || '',
          batchNotes: tank.batchNotes || '',
          lastDistillationRun: tank.lastDistillationRun || '',
          owner: tank.tankOwner || tank.owner || ''
        }))
        items.push(...statusItems)
      }
      setTankStatuses(items)
    } catch (err) {
      console.error('Error loading tank statuses:', err)
      setError(err.message)
      setTankStatuses([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!userId) { alert('You must be signed in to delete tank statuses.'); return }
    if (!window.confirm('Are you sure you want to delete this tank status?')) return
    try {
      await dynamoDBService.deleteItem('tank_status', { id }, userId)
      loadTankStatuses()
    } catch (err) {
      console.error('Error deleting tank status:', err)
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const handleOverview = (item) => {
    if (item) setOverviewItem(item)
  }

  const handleEditItem = (item) => {
    if (item) setEditItem(item)
  }

  const totalItems = tankStatuses.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = tankStatuses.slice(startIndex, endIndex)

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
    if (num === '' || num === null || num === undefined) return '0.00'
    const value = typeof num === 'number' ? num : parseFloat(num) || 0
    return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  }

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '—'
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const year = date.getFullYear()
      return `${month}/${day}/${year}`
    } catch {
      return '—'
    }
  }

  const formatPercent = (num) => {
    if (num === '' || num === null || num === undefined) return '0.00 %'
    const value = typeof num === 'number' ? num : parseFloat(num) || 0
    return `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`
  }

  const getTankName = (tankId, tankName) => {
    if (tankName) return tankName
    const tank = tanks.find(t => t.id === tankId)
    return tank?.name || '—'
  }

  const getInternalSpiritTypeName = (typeId) => {
    if (!typeId) return '—'
    const type = internalSpiritTypes.find(t => t.id === typeId || t.internalSpiritType === typeId)
    return type?.internalSpiritType || type?.name || typeId || '—'
  }

  return (
    <>
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Tanks
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-title text-txt-primary">
            Tank Status
          </h1>
          <div className="flex flex-wrap gap-3">
<button onClick={() => exportToCsv('tank-status.csv', tankStatuses)} className="px-4 py-2 bg-raised border border-border text-txt-primary rounded-card hover:bg-base/30 hover:border-gray-500 transition-colors duration-150 font-semibold text-sm btn-export-csv">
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
        <div className="flex-1 overflow-auto">
          <table className="table-fixed w-full divide-y divide-border-subtle">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[4%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[5%]" />
              <col className="w-[6%]" />
              <col className="w-[6%]" />
              <col className="w-[3%]" />
            </colgroup>
            <thead className="bg-raised">
              <tr>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Commands
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Tank Name
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Account
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Internal Spirit Type
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Sub-Type
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  WG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  PF
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  PG
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  % Full
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Net Wt (Lbs)
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Anticipated Use
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Est. Cases
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Date
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Age of Spirits
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-right text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Last Dumped Bbl No.
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Batch Notes
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Last Distillation Run#/L...
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-left text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  Owner
                </th>
                <th scope="col" className="px-1.5 py-1.5 text-center text-[11px] font-medium text-txt-secondary uppercase tracking-wider leading-tight">
                  $
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="text-txt-muted text-sm">Loading tank status...</div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="text-red-400 text-sm">Error: {error}</div>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="19" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-txt-muted text-sm">No items to display</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((status) => {
                  const tankName = getTankName(status.tankId, status.tankName)
                  const account = status.account || 'Empty'
                  const internalSpiritType = getInternalSpiritTypeName(status.internalSpiritType)
                  const subType = status.subType || '—'
                  const wg = formatNumber(status.weightGallons, 2)
                  const pf = formatNumber(status.proofGallons, 1)
                  const pg = formatNumber(status.pureGallons, 2)
                  const percentFull = formatPercent(status.percentFull)
                  const netWt = formatNumber(status.netWeight, 2)
                  const anticipatedUse = status.anticipatedUse || '—'
                  const estCases = status.estCases || 0
                  const date = formatDate(status.date)
                  const ageOfSpirits = status.ageOfSpirits || '—'
                  const lastDumpedBblNo = status.lastDumpedBblNo || '—'
                  const batchNotes = status.batchNotes || '—'
                  const lastDistillationRun = status.lastDistillationRun || '—'
                  const owner = status.owner || '—'

                  return (
                    <tr key={status.id} className="hover:bg-raised/50 transition-colors">
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(status.id)} className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium" title="Delete">D</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleEditItem(status)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Edit">E</button>
                          <span className="text-txt-muted">|</span>
                          <button onClick={() => handleOverview(status)} className="text-accent-gold hover:text-accent-gold-light transition-colors duration-150 font-medium" title="Overview">O</button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={tankName}>{tankName}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={account}>{account}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={internalSpiritType}>{internalSpiritType}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={subType}>{subType}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={wg}>{wg}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pf}>{pf}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={pg}>{pg}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={percentFull}>{percentFull}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={netWt}>{netWt}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={anticipatedUse}>{anticipatedUse}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={estCases}>{estCases}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={date}>{date}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={ageOfSpirits}>{ageOfSpirits}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-right">
                        <div className="truncate text-right" title={lastDumpedBblNo}>{lastDumpedBblNo}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={batchNotes}>{batchNotes}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={lastDistillationRun}>{lastDistillationRun}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight">
                        <div className="truncate" title={owner}>{owner}</div>
                      </td>
                      <td className="px-1.5 py-1.5 text-[11px] text-txt-secondary leading-tight text-center">
                        <span className="text-txt-muted">$</span>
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
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              &lt;
            </button>
            <button
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-button transition-colors duration-150 font-medium disabled:opacity-50 disabled:cursor-not-allowed bg-raised text-txt-secondary hover:bg-base/30"
            >
              1
            </button>
            <span className="text-txt-secondary px-4">
              Page <span className="font-semibold text-accent-gold">{currentPage}</span> of <span className="font-semibold text-accent-gold">{totalPages || 1}</span>
            </span>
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
              {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} items
            </span>
            <button className="px-4 py-2 rounded-button bg-raised text-txt-secondary transition-colors duration-150 font-medium flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
 
    <BulkUploadModal
      isOpen={showBulkUpload}
      onClose={() => setShowBulkUpload(false)}
      onUploadComplete={() => { setShowBulkUpload(false); loadTankStatuses() }}
      uploadConfig={tankStatusConfig}
    />
    <OverviewModal isOpen={!!overviewItem} onClose={() => setOverviewItem(null)} item={overviewItem} config={tankStatusConfig} />
    <EditModal isOpen={!!editItem} onClose={() => setEditItem(null)} item={editItem} config={tankStatusConfig} onSaveComplete={() => { setEditItem(null); loadTankStatuses() }} />
    </>
  )
}

export default TankStatus
