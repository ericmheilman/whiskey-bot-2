import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function NewFillStep2() {
 const navigate = useNavigate()
 const location = useLocation()
 const userId = useUserId()
 
 // Get data from Step 1
 const step1Data = location.state?.step1Data
 const step1FormData = step1Data?.formData || {}
 const step1BarrelAttributes = step1Data?.barrelAttributes || {}
 const step1ConsumableMaterials = step1Data?.consumableMaterials || []

 console.log('[NewFillStep2] Rendering, step1Data:', step1Data, 'location.state:', location.state)

 // Early return if no step1Data - must be before any useState calls
 if (!step1Data) {
 console.log('[NewFillStep2] No step1Data, showing fallback message')
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="form-container p-8 text-center">
 <h1 className="text-heading text-txt-secondary mb-4">No Data Found</h1>
 <p className="text-txt-muted mb-6">Please complete Step 1 first before proceeding to Step 2.</p>
 <button
 onClick={() => navigate('/barrels/new-fill')}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-semibold"
 >
 Go to Step 1
 </button>
 </div>
 </div>
 )
 }

 // Get selected tank info
 const [selectedTank, setSelectedTank] = useState(null)
 const [loadingTank, setLoadingTank] = useState(false)

 const [formData, setFormData] = useState(() => ({
 barrelQty: step1FormData?.barrelQty || '1',
 cooperageSize: step1FormData?.cooperageSize || '14.00',
 cooperageUnit: step1FormData?.cooperageUnit || 'gallons',
 truePFABV: '4.0',
 truePFABVUnit: 'proof',
 overwriteAllRows: false,
 overwriteValue: '',
 barrelNumber: step1FormData?.startBarrelNumber || '911',
 lotIdentificationNo: step1FormData?.lotIdentificationNo || '26B02',
 internalLotName: step1FormData?.internalLotName || '',
 barrelType: '',
 volume: '14.00',
 volumeUnit: 'PG',
 orgPGLAA: '0.56',
 orgPGLAAUnit: 'PG',
 location: step1FormData?.location || '',
 startingAmount: '1401.25',
 startingAmountUnit: 'PG',
 totalAmountBarrelled: '0.56',
 totalAmountBarrelledUnit: 'PG',
 amountRemaining: '1400.69',
 amountRemainingUnit: 'PG',
 loss: '0.00',
 lossUnit: 'PG',
 assignRackhouseSlots: step1FormData?.assignRackhouseSlots || false
 }))

 const [barrelRows, setBarrelRows] = useState(() => {
 const qty = parseInt(step1FormData?.barrelQty) || 1
 const rows = []
 const startBarrelNumber = parseInt(step1FormData?.startBarrelNumber) || 911
 
 for (let i = 0; i < qty; i++) {
 rows.push({
 barrelNumber: String(startBarrelNumber + i),
 lotIdentificationNo: step1FormData?.lotIdentificationNo || '26B02',
 internalLotName: step1FormData?.internalLotName || '',
 barrelType: 'New 30 G [Lot: N/A] [Qty: -14.000000]',
 volume: step1FormData?.cooperageSize || '14.00',
 volumeUnit: 'Gal',
 orgPGLAA: '0.56',
 orgPGLAAUnit: 'PG',
 location: step1FormData?.location || ''
 })
 }
 return rows
 })

 const emptyBarrelStock = [
 'New 30 G [Lot: N/A] [Qty: -14.000000]',
 'Used 53 G [Lot: N/A] [Qty: 25.000000]',
 'New 53 G [Lot: N/A] [Qty: 10.000000]',
 'Used 30 G [Lot: N/A] [Qty: 5.000000]'
 ]

 // Load selected tank details
 useEffect(() => {
 if (step1FormData?.sourceTank && userId) {
 loadTankDetails(step1FormData.sourceTank)
 }
 }, [step1FormData?.sourceTank, userId])

 const loadTankDetails = async (tankId) => {
 if (!userId || !tankId) return
 try {
 setLoadingTank(true)
 const tank = await dynamoDBService.getItem('tanks', { id: tankId }, userId)
 setSelectedTank(tank)
 } catch (err) {
 console.error('Error loading tank:', err)
 } finally {
 setLoadingTank(false)
 }
 }

 const handleInputChange = (e) => {
 const { name, value, type, checked } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: type === 'checkbox' ? checked : value
 }))
 }

 const handleRowChange = (index, field, value) => {
 const updatedRows = [...barrelRows]
 updatedRows[index][field] = value
 setBarrelRows(updatedRows)
 }

 const handleCancel = () => {
 navigate('/barrels/new-fill')
 }

 const handleEnterReceipt = () => {
 navigate('/barrels/create-receipt', { 
 state: { 
 returnPath: '/barrels/new-fill/step-2',
 fromNewFill: true
 } 
 })
 }

 // Format tank display string
 const getTankDisplayString = () => {
 if (!selectedTank) return 'No tank selected'
 
 const name = selectedTank.name || 'Unnamed Tank'
 const pg = selectedTank.currentPG || 1401.25
 const pf = selectedTank.currentPF || 174.2
 const laa = selectedTank.currentLAA || 2652.163
 const abv = selectedTank.currentABV || 87.10
 const account = selectedTank.account || 'Production'
 
 return `${name}: Bourbon (${pg} PG @ ${pf} PF / ${laa} LAA @ ${abv} ABV) | ${account}`
 }

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <h1 className="page-header-title mb-2">
 Fill Barrels: Step 2
 </h1>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
 {/* Left Column */}
 <div className="space-y-6">
 {/* Enter Receipt Button */}
 <div>
 <button
 type="button"
 onClick={handleEnterReceipt}
 className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors font-medium flex items-center gap-2"
 >
 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
 </svg>
 Enter Receipt
 </button>
 </div>

 {/* Selected Source Tank */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Selected Source Tank
 </label>
 <div className="px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary">
 {loadingTank ? (
 <span className="text-txt-muted">Loading tank details...</span>
 ) : (
 <span>Barrel Tank: {getTankDisplayString()}</span>
 )}
 </div>
 </div>

 {/* Source Spirit Age */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Source Spirit Age
 </label>
 <div className="px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary">
 N/A
 </div>
 </div>

 {/* Barrel Qty */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Barrel Qty
 </label>
 <input
 type="number"
 name="barrelQty"
 value={formData.barrelQty}
 onChange={handleInputChange}
 min="1"
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Cooperage Size */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Cooperage Size
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="cooperageSize"
 value={formData.cooperageSize}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, cooperageUnit: 'gallons' }))}
 className={`px-4 py-3 transition-colors ${
 formData.cooperageUnit === 'gallons'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Gallons
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, cooperageUnit: 'liters' }))}
 className={`px-4 py-3 transition-colors ${
 formData.cooperageUnit === 'liters'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Liters
 </button>
 </div>
 </div>
 </div>

 {/* True PF/ABV */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 True PF/ABV
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="truePFABV"
 value={formData.truePFABV}
 onChange={handleInputChange}
 step="0.1"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, truePFABVUnit: 'proof' }))}
 className={`px-4 py-3 transition-colors ${
 formData.truePFABVUnit === 'proof'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 Proof
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, truePFABVUnit: 'abv' }))}
 className={`px-4 py-3 transition-colors ${
 formData.truePFABVUnit === 'abv'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 ABV
 </button>
 </div>
 </div>
 </div>

 {/* Overwrite All Rows */}
 <div>
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 name="overwriteAllRows"
 checked={formData.overwriteAllRows}
 onChange={handleInputChange}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Overwrite All Rows</span>
 </label>
 {formData.overwriteAllRows && (
 <input
 type="text"
 name="overwriteValue"
 value={formData.overwriteValue}
 onChange={handleInputChange}
 placeholder="Enter value to overwrite all rows"
 className="mt-2 w-full px-4 py-3 input-dark"
 />
 )}
 </div>
 </div>

 {/* Right Column */}
 <div className="space-y-6">
 {/* Barrel Number */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Barrel Number
 </label>
 <input
 type="text"
 name="barrelNumber"
 value={formData.barrelNumber}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Lot Identification No. */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Lot Identification No.
 </label>
 <input
 type="text"
 name="lotIdentificationNo"
 value={formData.lotIdentificationNo}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Internal Lot Name */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Internal Lot Name
 </label>
 <input
 type="text"
 name="internalLotName"
 value={formData.internalLotName}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>

 {/* Barrel Type [Lot][Qty] */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Barrel Type [Lot][Qty]
 </label>
 <select
 name="barrelType"
 value={formData.barrelType}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 >
 <option value="">Select barrel type...</option>
 {emptyBarrelStock.map((type) => (
 <option key={type} value={type}>
 {type}
 </option>
 ))}
 </select>
 </div>

 {/* Volume */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Volume
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="volume"
 value={formData.volume}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, volumeUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.volumeUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, volumeUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.volumeUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Org PG/LAA */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Org PG/LAA
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="orgPGLAA"
 value={formData.orgPGLAA}
 onChange={handleInputChange}
 step="0.01"
 min="0"
 className="flex-1 px-4 py-3 input-dark"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, orgPGLAAUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.orgPGLAAUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, orgPGLAAUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.orgPGLAAUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Location */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Location
 </label>
 <input
 type="text"
 name="location"
 value={formData.location}
 onChange={handleInputChange}
 className="w-full px-4 py-3 input-dark"
 />
 </div>
 </div>
 </div>

 {/* Barrel Rows Table */}
 <div className="mt-8">
 <div className="overflow-x-auto">
 <table className="min-w-full border border-border">
 <thead className="bg-raised">
 <tr>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Barrel Number</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Lot Identification No.</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Internal Lot Name</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Barrel Type [Lot][Qty]</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Volume</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Org PG/LAA</th>
 <th className="px-4 py-2 text-left text-xs font-medium text-txt-secondary uppercase">Location</th>
 </tr>
 </thead>
 <tbody className="bg-raised divide-y divide-gray-200">
 {barrelRows.map((row, index) => (
 <tr key={index} className="hover:bg-base/30">
 <td className="px-4 py-3 whitespace-nowrap">
 <input
 type="text"
 value={row.barrelNumber}
 onChange={(e) => handleRowChange(index, 'barrelNumber', e.target.value)}
 className="w-full px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <input
 type="text"
 value={row.lotIdentificationNo}
 onChange={(e) => handleRowChange(index, 'lotIdentificationNo', e.target.value)}
 className="w-full px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <input
 type="text"
 value={row.internalLotName}
 onChange={(e) => handleRowChange(index, 'internalLotName', e.target.value)}
 className="w-full px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <select
 value={row.barrelType}
 onChange={(e) => handleRowChange(index, 'barrelType', e.target.value)}
 className="w-full px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 >
 <option value="">Select...</option>
 {emptyBarrelStock.map((type) => (
 <option key={type} value={type}>
 {type}
 </option>
 ))}
 </select>
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <div className="flex gap-1">
 <input
 type="number"
 value={row.volume}
 onChange={(e) => handleRowChange(index, 'volume', e.target.value)}
 step="0.01"
 className="w-20 px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 <div className="flex border border-border rounded overflow-hidden">
 <button
 type="button"
 onClick={() => handleRowChange(index, 'volumeUnit', 'Gal')}
 className={`px-2 py-1 text-xs transition-colors ${
 row.volumeUnit === 'Gal'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-raised text-txt-secondary'
 }`}
 >
 Gal
 </button>
 <button
 type="button"
 onClick={() => handleRowChange(index, 'volumeUnit', 'L')}
 className={`px-2 py-1 text-xs transition-colors ${
 row.volumeUnit === 'L'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-raised text-txt-secondary'
 }`}
 >
 L
 </button>
 </div>
 </div>
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <div className="flex gap-1">
 <input
 type="number"
 value={row.orgPGLAA}
 onChange={(e) => handleRowChange(index, 'orgPGLAA', e.target.value)}
 step="0.01"
 className="w-20 px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 <div className="flex border border-border rounded overflow-hidden">
 <button
 type="button"
 onClick={() => handleRowChange(index, 'orgPGLAAUnit', 'PG')}
 className={`px-2 py-1 text-xs transition-colors ${
 row.orgPGLAAUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-raised text-txt-secondary'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => handleRowChange(index, 'orgPGLAAUnit', 'LAA')}
 className={`px-2 py-1 text-xs transition-colors ${
 row.orgPGLAAUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-raised text-txt-secondary'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </td>
 <td className="px-4 py-3 whitespace-nowrap">
 <input
 type="text"
 value={row.location}
 onChange={(e) => handleRowChange(index, 'location', e.target.value)}
 className="w-full px-2 py-1 border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
 />
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>

 {/* Amount Tracking Section */}
 <div className="mt-8 pt-6 section-divider space-y-6">
 {/* Starting Amount (In Tank) */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Starting Amount (In Tank)
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="startingAmount"
 value={formData.startingAmount}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, startingAmountUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.startingAmountUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, startingAmountUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.startingAmountUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Total Amount Barrelled */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Total Amount Barrelled
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="totalAmountBarrelled"
 value={formData.totalAmountBarrelled}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, totalAmountBarrelledUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.totalAmountBarrelledUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, totalAmountBarrelledUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.totalAmountBarrelledUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Amount Remaining In Tank */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Amount Remaining In Tank
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="amountRemaining"
 value={formData.amountRemaining}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, amountRemainingUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.amountRemainingUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, amountRemainingUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.amountRemainingUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>

 {/* Informational Text */}
 <p className="text-sm text-txt-muted italic">
 The gain or loss shown below will ONLY be recorded for source tanks in the storage account. It is informational only for the production account.
 </p>

 {/* Loss */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">
 Loss
 </label>
 <div className="flex gap-2">
 <input
 type="number"
 name="loss"
 value={formData.loss}
 onChange={handleInputChange}
 step="0.01"
 readOnly
 className="flex-1 px-4 py-3 bg-base/30 border border-border rounded-button text-txt-primary cursor-not-allowed"
 />
 <div className="flex border border-border rounded-button overflow-hidden">
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, lossUnit: 'PG' }))}
 className={`px-4 py-3 transition-colors ${
 formData.lossUnit === 'PG'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 PG
 </button>
 <button
 type="button"
 onClick={() => setFormData(prev => ({ ...prev, lossUnit: 'LAA' }))}
 className={`px-4 py-3 transition-colors ${
 formData.lossUnit === 'LAA'
 ? 'bg-green-500 text-txt-primary'
 : 'bg-base text-txt-muted hover:bg-raised'
 }`}
 >
 LAA
 </button>
 </div>
 </div>
 </div>
 </div>

 {/* Assign Rackhouse Slots */}
 <div className="pt-6 section-divider">
 <label className="flex items-center gap-3 cursor-pointer">
 <input
 type="checkbox"
 name="assignRackhouseSlots"
 checked={formData.assignRackhouseSlots}
 onChange={handleInputChange}
 className="w-5 h-5 rounded border-border text-accent-gold focus:ring-accent-gold/20 focus:ring-2"
 />
 <span className="text-txt-secondary font-semibold">Assign Rackhouse Slots</span>
 </label>
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-4 pt-6 section-divider">
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold "
 >
 Cancel
 </button>
 <button
 type="button"
 onClick={(e) => {
 e.preventDefault()
 // Preserve step1Data from location.state or use the one we have in scope
 const currentStep1Data = location.state?.step1Data || (step1Data ? { formData: step1FormData, barrelAttributes: step1BarrelAttributes, consumableMaterials: step1ConsumableMaterials } : null)
 
 const navigationState = {
 step1Data: currentStep1Data,
 step2Data: {
 formData,
 barrelRows
 }
 }
 console.log('[NewFillStep2] Navigating to Step 3 with state:', navigationState)
 navigate('/barrels/new-fill/step-3', {
 state: navigationState
 })
 }}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button hover:bg-amber-800 transition-colors duration-150 font-semibold "
 >
 Next
 </button>
 </div>
 </form>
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

export default NewFillStep2

