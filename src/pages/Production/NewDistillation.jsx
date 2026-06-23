import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { getHeartsProofGallons } from '../../utils/ttbDistillationRollup'

function NewDistillation() {
 const navigate = useNavigate()
 const userId = useUserId()
 const [currentStep, setCurrentStep] = useState(1)
 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [loadingSpiritTypes, setLoadingSpiritTypes] = useState(true)
 const [fermenters, setFermenters] = useState([])
 const [fermentationCooks, setFermentationCooks] = useState([])
 const [loadingFermenters, setLoadingFermenters] = useState(true)
 const [availableRawMaterials, setAvailableRawMaterials] = useState([])
 const [loadingRawMaterials, setLoadingRawMaterials] = useState(false)

 const [formData, setFormData] = useState({
 timestamp: new Date().toLocaleString('en-US', { 
 month: 'numeric', 
 day: 'numeric', 
 year: 'numeric', 
 hour: 'numeric', 
 minute: '2-digit',
 hour12: true 
 }),
 internalSpiritType: '',
 distillationNumber: '729',
 lotName: '',
 notes: ''
 })

 const [distillationInputs, setDistillationInputs] = useState({
 useFermenters: false,
 useProductionTanks: false,
 useStorageTanks: false,
 useProcessingTanks: false,
 useBotanicals: false
 })

 const [distillates, setDistillates] = useState({
 createHearts: { enabled: false, tankQty: 0 },
 createLowWines: { enabled: false, tankQty: 0 },
 createHeads: { enabled: false, tankQty: 0 },
 createTails: { enabled: false, tankQty: 0 },
 createFeints: { enabled: false, tankQty: 0 }
 })

 // Step 2 state
 const [fermenterInputs, setFermenterInputs] = useState([])
 const [unitMultiplier, setUnitMultiplier] = useState('1.00')
 const [rawMaterials, setRawMaterials] = useState([])
 const [selectedRawMaterial, setSelectedRawMaterial] = useState('')

 // Step 3 state
 const [tanks, setTanks] = useState([])
 const [loadingTanks, setLoadingTanks] = useState(false)
 const [accounts, setAccounts] = useState([])
 const [loadingAccounts, setLoadingAccounts] = useState(false)
 const [selectedTank, setSelectedTank] = useState(null)
 const [step3Data, setStep3Data] = useState({
 distillateType: '',
 internalSpiritType: '',
 destinationTank: '',
 account: '',
 observedPFABV: '',
 observedPFABVUnit: 'PF', // PF or ABV
 sampleTemp: '60.0',
 sampleTempUnit: 'F', // F or C
 tareWeight: '0.00',
 tareWeightUnit: 'Lbs', // Lbs or Kg
 grossWeight: '',
 grossWeightUnit: 'Lbs', // Lbs or Kg
 observedVolume: '',
 observedVolumeUnit: 'Gal', // Gal or L
 batchTemp: '60.0',
 batchTempUnit: 'F' // F or C
 })

 // Step 4 state
 const [step4Data, setStep4Data] = useState({
 notes: '',
 laborHours: '',
 yieldUnit: 'PG' // PG or ABV
 })

 // Load internal spirit types from database
 useEffect(() => {
 if (userId) {
 loadInternalSpiritTypes()
 } else {
 // Wait a bit if userId is not available yet
 const timer = setTimeout(() => {
 if (userId) {
 loadInternalSpiritTypes()
 } else {
 setLoadingSpiritTypes(false)
 console.warn('No userId available, cannot load internal spirit types')
 }
 }, 500)
 return () => clearTimeout(timer)
 }
 }, [userId])

 const loadRawMaterials = async () => {
 if (!userId) {
 console.warn('[loadRawMaterials] Cannot load: userId is missing')
 setLoadingRawMaterials(false)
 setAvailableRawMaterials([])
 return
 }
 try {
 setLoadingRawMaterials(true)
 console.log('[loadRawMaterials] Starting load for userId:', userId)
 const items = await dynamoDBService.scanTable('raw_materials', userId)
 console.log('[loadRawMaterials] Received items:', items?.length || 0, 'items', items)
 
 if (!items || items.length === 0) {
 console.warn('[loadRawMaterials] No raw materials found')
 setAvailableRawMaterials([])
 setLoadingRawMaterials(false)
 return
 }
 
 // Sort by name
 const sortedItems = [...items].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
 console.log('[loadRawMaterials] Setting', sortedItems.length, 'sorted items')
 setAvailableRawMaterials(sortedItems)
 setLoadingRawMaterials(false)
 console.log('[loadRawMaterials] Load complete')
 } catch (err) {
 console.error('[loadRawMaterials] Error:', err)
 console.error('[loadRawMaterials] Error details:', {
 message: err.message,
 name: err.name,
 stack: err.stack
 })
 setAvailableRawMaterials([])
 setLoadingRawMaterials(false)
 }
 }

 // Debug: Log when availableRawMaterials changes
 useEffect(() => {
 console.log('availableRawMaterials state changed:', availableRawMaterials.length, 'items', availableRawMaterials)
 }, [availableRawMaterials])


 // Load raw materials when entering step 2
 useEffect(() => {
 if (currentStep === 2) {
 console.log('[useEffect] Step 2 reached, userId:', userId)
 if (userId) {
 console.log('[useEffect] Calling loadRawMaterials immediately')
 loadRawMaterials()
 } else {
 console.log('[useEffect] userId not ready, waiting...')
 // Retry after a short delay if userId isn't ready
 const timer = setTimeout(() => {
 if (userId) {
 console.log('[useEffect] Retrying loadRawMaterials with userId:', userId)
 loadRawMaterials()
 } else {
 console.warn('[useEffect] No userId available after timeout')
 setLoadingRawMaterials(false)
 setAvailableRawMaterials([])
 }
 }, 1000)
 return () => clearTimeout(timer)
 }
 } else {
 // Reset when leaving step 2
 setAvailableRawMaterials([])
 setLoadingRawMaterials(false)
 }
 }, [currentStep, userId])

 // Load fermenters and fermentation cooks when moving to step 2
 useEffect(() => {
 if (currentStep === 2 && userId) {
 console.log('Step 2 reached, loading data for userId:', userId)
 loadFermentersAndCooks()
 }
 }, [currentStep, userId])

 // Load tanks and accounts when moving to step 3
 useEffect(() => {
 if (currentStep === 3 && userId) {
 loadTanks()
 loadAccounts()
 }
 }, [currentStep, userId])

 // Set default internal spirit type and distillate type from step 1 when entering step 3
 useEffect(() => {
 if (currentStep === 3) {
 const distillateType = getDistillateTypeFromStep1()
 setStep3Data(prev => ({
 ...prev,
 internalSpiritType: formData.internalSpiritType || prev.internalSpiritType,
 distillateType: distillateType || prev.distillateType
 }))
 }
 }, [currentStep, formData.internalSpiritType, distillates])

 // Reset selected tank when destination tank changes
 useEffect(() => {
 if (step3Data.destinationTank) {
 const tank = tanks.find(t => t.id === step3Data.destinationTank)
 setSelectedTank(tank || null)
 } else {
 setSelectedTank(null)
 }
 }, [step3Data.destinationTank, tanks])

 const loadTanks = async () => {
 if (!userId) {
 setLoadingTanks(false)
 return
 }
 try {
 setLoadingTanks(true)
 const items = await dynamoDBService.scanTable('tanks', userId)
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.name || '').localeCompare(b.name || '')
 })
 setTanks(items)
 } catch (err) {
 console.error('Error loading tanks:', err)
 setTanks([])
 } finally {
 setLoadingTanks(false)
 }
 }

 const loadAccounts = async () => {
 if (!userId) {
 setLoadingAccounts(false)
 return
 }
 try {
 setLoadingAccounts(true)
 const items = await dynamoDBService.scanTable('accounts', userId)
 // Sort by name
 items.sort((a, b) => (a.name || a.accountName || '').localeCompare(b.name || b.accountName || ''))
 setAccounts(items)
 } catch (err) {
 console.error('Error loading accounts:', err)
 setAccounts([])
 } finally {
 setLoadingAccounts(false)
 }
 }

 const loadInternalSpiritTypes = async () => {
 if (!userId) {
 setLoadingSpiritTypes(false)
 return
 }
 try {
 setLoadingSpiritTypes(true)
 console.log('Loading internal spirit types for userId:', userId)
 const items = await dynamoDBService.scanTable('internal_spirit_types', userId)
 console.log('Loaded internal spirit types:', items.length, 'items')
 // Sort by sortOrder, then by name
 items.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.internalSpiritType || '').localeCompare(b.internalSpiritType || '')
 })
 setInternalSpiritTypes(items)
 } catch (err) {
 console.error('Error loading internal spirit types:', err)
 // Set empty array on error so UI shows the error state
 setInternalSpiritTypes([])
 } finally {
 setLoadingSpiritTypes(false)
 }
 }

 const loadFermentersAndCooks = async () => {
 if (!userId) {
 setLoadingFermenters(false)
 return
 }
 try {
 setLoadingFermenters(true)
 const [fermenterList, cooks] = await Promise.all([
 dynamoDBService.scanTable('fermenters', userId).catch(() => []),
 dynamoDBService.scanTable('fermentation_cooks', userId).catch(() => [])
 ])
 
 setFermenters(fermenterList)
 setFermentationCooks(cooks)
 
 // Create fermenter inputs with active cook data
 const activeCooksByFermenter = {}
 cooks.forEach(cook => {
 const fermenterName = cook.fermenter || 
 (cook.fermenterAllocations && cook.fermenterAllocations[0]?.fermenter) ||
 cook.fermenterName || ''
 if (fermenterName) {
 if (!activeCooksByFermenter[fermenterName] || 
 new Date(cook.timestamp || cook.createdAt || 0) > 
 new Date(activeCooksByFermenter[fermenterName].timestamp || activeCooksByFermenter[fermenterName].createdAt || 0)) {
 activeCooksByFermenter[fermenterName] = cook
 }
 }
 })
 
 const inputs = fermenterList.map(fermenter => {
 const fermenterName = fermenter.name || fermenter.id || ''
 const activeCook = activeCooksByFermenter[fermenterName]
 
 // Calculate age in days
 let age = 0
 if (activeCook) {
 const cookDate = new Date(activeCook.timestamp || activeCook.createdAt || 0)
 const now = new Date()
 age = Math.floor((now - cookDate) / (1000 * 60 * 60 * 24))
 }
 
 // Get current total volume
 let currentTotalVolume = 0
 if (activeCook) {
 if (activeCook.fermenterAllocations && activeCook.fermenterAllocations.length > 0) {
 const allocation = activeCook.fermenterAllocations.find(a => 
 (a.fermenter === fermenterName) || (a.fermenterName === fermenterName)
 )
 if (allocation) {
 currentTotalVolume = parseFloat(allocation.volume || allocation.fillGallons || 0)
 }
 } else {
 currentTotalVolume = parseFloat(activeCook.totalBatchSize || activeCook.fillGallons || 0)
 }
 }
 
 return {
 fermenterId: fermenter.id,
 fermenterName: fermenterName,
 cookId: activeCook?.id || '',
 cookNumber: activeCook?.cookNumber || activeCook?.cookNo || '',
 mashBill: activeCook?.mashBillName || activeCook?.mashBill || 'Empty',
 age: age,
 currentTotalVolume: currentTotalVolume,
 currentTotalVolumeEnabled: false,
 volumeDistilled: 0,
 volumeDistilledEnabled: false
 }
 })
 
 // Sort by fermenter name
 inputs.sort((a, b) => a.fermenterName.localeCompare(b.fermenterName))
 setFermenterInputs(inputs)
 } catch (err) {
 console.error('Error loading fermenters and cooks:', err)
 setFermenters([])
 setFermentationCooks([])
 } finally {
 setLoadingFermenters(false)
 }
 }

 const handleInputChange = (e) => {
 const { name, value } = e.target
 setFormData(prev => ({
 ...prev,
 [name]: value
 }))
 }

 const handleDistillationInputChange = (e) => {
 const { name, checked } = e.target
 setDistillationInputs(prev => ({
 ...prev,
 [name]: checked
 }))
 }

 const handleDistillateChange = (key, field, value) => {
 setDistillates(prev => ({
 ...prev,
 [key]: {
 ...prev[key],
 [field]: field === 'enabled' ? value : Number(value)
 }
 }))
 }

 const handleTankQtyChange = (key, delta) => {
 setDistillates(prev => ({
 ...prev,
 [key]: {
 ...prev[key],
 tankQty: Math.max(0, prev[key].tankQty + delta)
 }
 }))
 }

 // Step 2 handlers
 const handleFermenterInputChange = (index, field, value) => {
 const updated = [...fermenterInputs]
 if (field === 'volumeDistilledEnabled' || field === 'currentTotalVolumeEnabled') {
 updated[index][field] = value
 } else if (field === 'volumeDistilled') {
 updated[index][field] = parseFloat(value) || 0
 }
 setFermenterInputs(updated)
 }

 const handleSetAllVolume = (index) => {
 const updated = [...fermenterInputs]
 updated[index].volumeDistilled = updated[index].currentTotalVolume
 setFermenterInputs(updated)
 }

 const handleStep2Next = (e) => {
 e.preventDefault()
 // Move to step 3
 setCurrentStep(3)
 }

 const handleStep2Back = () => {
 setCurrentStep(1)
 }

 // Step 3 handlers
 const handleStep3InputChange = (field, value) => {
 setStep3Data(prev => ({
 ...prev,
 [field]: value
 }))
 }

 const handleStep3UnitToggle = (field) => {
 setStep3Data(prev => {
 const unitMap = {
 observedPFABVUnit: { 'PF': 'ABV', 'ABV': 'PF' },
 sampleTempUnit: { 'F': 'C', 'C': 'F' },
 tareWeightUnit: { 'Lbs': 'Kg', 'Kg': 'Lbs' },
 grossWeightUnit: { 'Lbs': 'Kg', 'Kg': 'Lbs' },
 observedVolumeUnit: { 'Gal': 'L', 'L': 'Gal' },
 batchTempUnit: { 'F': 'C', 'C': 'F' }
 }
 return {
 ...prev,
 [field]: unitMap[field]?.[prev[field]] || prev[field]
 }
 })
 }

 const handleDestinationTankChange = (tankId) => {
 handleStep3InputChange('destinationTank', tankId)
 const tank = tanks.find(t => t.id === tankId)
 setSelectedTank(tank || null)
 }

 const handleStep3Next = (e) => {
 e.preventDefault()
 
 // Validation: Destination Tank prerequisites
 if (step3Data.destinationTank) {
 const hasGrossWeight = step3Data.grossWeight && parseFloat(step3Data.grossWeight) > 0
 const hasObservedVolume = step3Data.observedVolume && parseFloat(step3Data.observedVolume) > 0
 const hasBatchTemp = step3Data.batchTemp && parseFloat(step3Data.batchTemp) !== 0
 
 // Either Gross Weight OR (Observed Volume AND Batch Temp) must be supplied
 if (!hasGrossWeight && (!hasObservedVolume || !hasBatchTemp)) {
 alert('Destination Tank: Either Gross Weight or (Observed Volume and Batch Temp) must be supplied.')
 return
 }
 
 // Gauge Error validation: If using Observed Volume (not Gross Weight), check if tank has existing contents
 // Note: This would require checking tank's current contents from database
 // For now, we'll show a warning if using Observed Volume without Gross Weight
 if (!hasGrossWeight && hasObservedVolume) {
 const tankName = selectedTank?.name || 'the selected tank'
 const confirmMessage = `Gauge Error [${tankName}]: If gauging a tank with existing contents, be sure to use the GROSS gauge. Alternatively, select an empty tank as the destination. Do you want to continue?`
 if (!window.confirm(confirmMessage)) {
 return
 }
 }
 }
 
 // Navigate to Step 4 of 4
 console.log('Navigating to step 4')
 setCurrentStep(4)
 }

 const handleStep3Back = () => {
 setCurrentStep(2)
 }

 // Step 4 handlers
 const handleStep4InputChange = (field, value) => {
 setStep4Data(prev => ({
 ...prev,
 [field]: value
 }))
 }

 const handleStep4YieldUnitToggle = () => {
 setStep4Data(prev => ({
 ...prev,
 yieldUnit: prev.yieldUnit === 'PG' ? 'ABV' : 'PG'
 }))
 }

 const calculateTotalYield = () => {
 // Sum up all volumeDistilled from step 2
 const totalVolume = fermenterInputs.reduce((sum, input) => {
 return sum + (input.volumeDistilled || 0)
 }, 0)
 return totalVolume
 }

 const getDistillateTypeDisplay = () => {
 if (distillates.createHearts.enabled) return 'Hearts_or_Finished'
 if (distillates.createLowWines.enabled) return 'Low_Wines'
 if (distillates.createHeads.enabled) return 'Heads'
 if (distillates.createTails.enabled) return 'Tails'
 if (distillates.createFeints.enabled) return 'Feints'
 return ''
 }

 const getDestinationTankName = () => {
 const tank = tanks.find(t => t.id === step3Data.destinationTank)
 return tank?.name || ''
 }

 const formatFermenterInputs = () => {
 return fermenterInputs
 .filter(input => input.volumeDistilled && input.volumeDistilled > 0)
 .map(input => {
 const fermenter = fermenters.find(f => f.id === input.fermenterId)
 const cook = fermentationCooks.find(c => 
 (c.fermenter === fermenter?.name || c.fermenterName === fermenter?.name) &&
 c.status === 'active'
 )
 const mashBill = cook?.mashBill || 'Unknown'
 const cookNumber = cook?.cookNumber || 'N/A'
 const volume = input.volumeDistilled || 0
 const unit = 'WG' // Wet Gallons
 const liters = (volume * 3.78541).toFixed(3) // Convert to liters
 return `${volume.toFixed(2)} ${unit} / ${liters} L from fermenter '${fermenter?.name || 'Unknown'}' (${mashBill}, ${cookNumber})`
 })
 .join('\n')
 }

 const formatDistillateSummary = () => {
 const yieldValue = calculateTotalYield()
 const pfValue = step3Data.observedPFABV || '0'
 const abvValue = step3Data.observedPFABVUnit === 'ABV' ? pfValue : (parseFloat(pfValue) / 2).toFixed(1)
 const pfDisplay = step3Data.observedPFABVUnit === 'PF' ? pfValue : (parseFloat(pfValue) * 2).toFixed(1)
 const spiritType = getSelectedSpiritTypeName()
 const distillateType = getDistillateTypeDisplay()
 const tankName = getDestinationTankName()
 const account = step3Data.account || 'Production'
 
 // Calculate LAA (Liters of Absolute Alcohol)
 const volumeLiters = yieldValue * 3.78541
 const laa = (volumeLiters * parseFloat(abvValue) / 100).toFixed(3)
 
 return `Distilled ${yieldValue.toFixed(2)} PG @ ${pfDisplay} PF / ${laa} LAA @ ${abvValue} ABV of ${spiritType} [${distillateType}]. Added to tank '${tankName}' and tank account set to '${account}'.`
 }

 const formatGaugeDetails = () => {
 const parts = []
 
 if (step3Data.observedPFABV) {
 const pf = step3Data.observedPFABVUnit === 'PF' ? step3Data.observedPFABV : (parseFloat(step3Data.observedPFABV) * 2).toFixed(1)
 const abv = step3Data.observedPFABVUnit === 'ABV' ? step3Data.observedPFABV : (parseFloat(step3Data.observedPFABV) / 2).toFixed(1)
 parts.push(`PF=${pf} / ABV=${abv}`)
 }
 
 if (step3Data.sampleTemp) {
 const tempF = step3Data.sampleTempUnit === 'F' ? step3Data.sampleTemp : (parseFloat(step3Data.sampleTemp) * 9/5 + 32).toFixed(1)
 const tempC = step3Data.sampleTempUnit === 'C' ? step3Data.sampleTemp : ((parseFloat(step3Data.sampleTemp) - 32) * 5/9).toFixed(1)
 parts.push(`Sample Temp: F=${tempF} / C=${tempC}`)
 }
 
 if (step3Data.grossWeight) {
 const grossLbs = step3Data.grossWeightUnit === 'Lbs' ? step3Data.grossWeight : (parseFloat(step3Data.grossWeight) * 2.20462).toFixed(2)
 const grossKg = step3Data.grossWeightUnit === 'Kg' ? step3Data.grossWeight : (parseFloat(step3Data.grossWeight) / 2.20462).toFixed(2)
 parts.push(`Gross Weight: Lbs=${grossLbs} / Kg=${grossKg}`)
 }
 
 if (step3Data.tareWeight) {
 const tareLbs = step3Data.tareWeightUnit === 'Lbs' ? step3Data.tareWeight : (parseFloat(step3Data.tareWeight) * 2.20462).toFixed(2)
 const tareKg = step3Data.tareWeightUnit === 'Kg' ? step3Data.tareWeight : (parseFloat(step3Data.tareWeight) / 2.20462).toFixed(2)
 parts.push(`Tare Weight: Lbs=${tareLbs} / Kg=${tareKg}`)
 }
 
 return parts.join(' | ')
 }

 const handleStep4Submit = async (e) => {
 e.preventDefault()
 
 if (!userId) {
 alert('You must be signed in to submit a distillation run.')
 return
 }

 try {
 // Prepare distillation run data
 const spiritTypeId =
   String(step3Data.internalSpiritType || '').trim() || formData.internalSpiritType || ''
 const selectedSpirit = internalSpiritTypes.find((st) => String(st.id) === String(spiritTypeId))
 const spiritTypeName =
   selectedSpirit?.internalSpiritType || selectedSpirit?.name || spiritTypeId || ''

 const distillationRun = {
 id: `dist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
 timestamp: formData.timestamp,
 distillationNumber: formData.distillationNumber || '',
 lotName: formData.lotName || '',
 internalSpiritType: spiritTypeId,
 internalSpiritTypeName: spiritTypeName,
 totalYield: calculateTotalYield(),
 yieldUnit: step4Data.yieldUnit,
 distillateType: getDistillateTypeDisplay(),
 destinationTank: step3Data.destinationTank,
 destinationTankName: getDestinationTankName(),
 account: step3Data.account,
 observedPFABV: step3Data.observedPFABV,
 observedPFABVUnit: step3Data.observedPFABVUnit,
 sampleTemp: step3Data.sampleTemp,
 sampleTempUnit: step3Data.sampleTempUnit,
 tareWeight: step3Data.tareWeight,
 tareWeightUnit: step3Data.tareWeightUnit,
 grossWeight: step3Data.grossWeight,
 grossWeightUnit: step3Data.grossWeightUnit,
 observedVolume: step3Data.observedVolume,
 observedVolumeUnit: step3Data.observedVolumeUnit,
 batchTemp: step3Data.batchTemp,
 batchTempUnit: step3Data.batchTempUnit,
 fermenterInputs: fermenterInputs,
 notes: step4Data.notes,
 laborHours: step4Data.laborHours ? parseFloat(step4Data.laborHours) : null,
 createdAt: new Date().toISOString()
 }

 distillationRun.pgHearts = getHeartsProofGallons(distillationRun)

 // Save to database
 await dynamoDBService.putItem('distillation_runs', distillationRun, userId)
 
 alert('Distillation run submitted successfully!')
 navigate('/production/distillation-log')
 } catch (err) {
 console.error('Error submitting distillation run:', err)
 alert(`Failed to submit distillation run: ${err.message}`)
 }
 }

 const handleStep4Back = () => {
 setCurrentStep(3)
 }

 const handleAddRawMaterial = () => {
 if (!selectedRawMaterial) {
 alert('Please select a raw material to add')
 return
 }
 
 const material = availableRawMaterials.find(rm => rm.id === selectedRawMaterial)
 if (!material) {
 alert('Selected raw material not found')
 return
 }
 
 // Check if material is already added
 if (rawMaterials.some(rm => rm.id === material.id)) {
 alert('This raw material is already in the list')
 return
 }
 
 // Add raw material to the list
 const newMaterial = {
 id: material.id,
 material: material.name || 'Unnamed Material',
 lotNumber: '', // Will be filled in later
 warehouse: '', // Will be filled in later
 unit: material.unitOfMeas || material.measurementUnit || '',
 inventoryUnits: 0, // Will be loaded from inventory
 unitsConsumed: 0,
 costPerUnit: material.costPerUnit || 0,
 totalCost: 0
 }
 
 setRawMaterials([...rawMaterials, newMaterial])
 setSelectedRawMaterial('') // Reset selection
 }

 const formatNumber = (num, decimals = 2) => {
 if (num === '' || num === null || num === undefined) return ''
 return typeof num === 'number' ? num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : num
 }

 /** Step 3 gauge table is authoritative; step 1 duplicate was previously ignored on save (TTB lost vodka, etc.). */
 const getEffectiveSpiritTypeId = () =>
   String(step3Data.internalSpiritType || '').trim() || String(formData.internalSpiritType || '').trim()

 const getSelectedSpiritTypeName = () => {
   const id = getEffectiveSpiritTypeId()
   if (!id) return ''
   const selected = internalSpiritTypes.find((st) => String(st.id) === String(id))
   return selected?.internalSpiritType || selected?.name || id || ''
 }

 const getDistillateTypeFromStep1 = () => {
 // Map step 1 distillates to step 3 distillate type names
 const distillateMap = {
 createHearts: 'Hearts_or_Finished',
 createLowWines: 'Low_Wines',
 createHeads: 'Heads',
 createTails: 'Tails',
 createFeints: 'Feints'
 }
 
 // Find the first enabled distillate
 for (const [key, value] of Object.entries(distillates)) {
 if (value.enabled && distillateMap[key]) {
 return distillateMap[key]
 }
 }
 
 return ''
 }


 const handleNext = (e) => {
 e.preventDefault()
 
 // Validation: At least one distillation input must be selected
 const hasInput = distillationInputs.useFermenters || 
 distillationInputs.useProductionTanks || 
 distillationInputs.useStorageTanks || 
 distillationInputs.useProcessingTanks || 
 distillationInputs.useBotanicals
 
 if (!hasInput) {
 alert('Please select at least one valid input to the distillation run (Fermenters, Production Tanks, Storage Tanks, Processing Tanks, or Botanicals).')
 return
 }
 
 // Validation: At least one distillate type must be selected
 const hasDistillate = distillates.createHearts.enabled || 
 distillates.createLowWines.enabled || 
 distillates.createHeads.enabled || 
 distillates.createTails.enabled || 
 distillates.createFeints.enabled
 
 if (!hasDistillate) {
 alert('Please select at least one distillate type (Hearts, Low Wines, Heads, Tails, or Feints).')
 return
 }
 
 // Move to step 2
 setCurrentStep(2)
 }

 const handleCancel = () => {
 navigate('/production/distillation-log')
 }

 // Render Step 3
 if (currentStep === 3) {
 return (
 <div className="w-full mx-auto px-2 sm:px-4 lg:px-6 py-6">
 {/* Header Section */}
 <div className="mb-4 text-center">
 <div className="flex items-center justify-center gap-2 mb-2">
 <h1 className="text-3xl md:text-4xl font-bold text-txt-primary">
 Distillation Run: Step 3 of 4
 </h1>
 <a href="#" className="text-accent-gold hover:text-accent-gold text-sm ml-4">
 Help
 </a>
 </div>
 </div>

 {/* Form Container - White Background - Wider */}
 <div className="form-container p-6 mx-auto" style={{ maxWidth: '95%', minWidth: '1000px' }}>
 <form onSubmit={handleStep3Next} className="space-y-6">
 {/* Internal Spirit Type (Read-Only) */}
 <div className="pb-3 border-b border-border-subtle">
 <label className="block text-txt-muted text-sm font-medium mb-1">Internal Spirit Type</label>
 <div className="text-txt-primary text-base font-medium">{getSelectedSpiritTypeName() || '-'}</div>
 </div>

 {/* Validation Messages */}
 {step3Data.destinationTank && (
 <div className="mb-4 p-3 bg-raised border border-border rounded-button">
 <p className="text-sm text-accent-gold">
 <strong>Destination Tank:</strong> Either Gross Weight or (Observed Volume and Batch Temp) must be supplied.
 </p>
 {selectedTank && (
 <p className="text-sm text-accent-gold mt-1">
 <strong>Gauge Error [{selectedTank.name || 'Blending Tank'}]:</strong> If gauging a tank with existing contents, be sure to use the GROSS gauge. Alternatively, select an empty tank as the destination.
 </p>
 )}
 </div>
 )}

 {/* Always Gauge Total Tank Contents - Table Format */}
 <div>
 <h2 className="text-lg font-bold text-txt-secondary mb-3">Always Gauge Total Tank Contents</h2>
 <div className="overflow-x-auto">
 <table className="w-full border-collapse" style={{ minWidth: '1600px' }}>
 <thead>
 <tr className="border-b border-border">
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '180px' }}>Distillate Type</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '180px' }}>Internal Spirit Type</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '200px' }}>Destination Tank</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '150px' }}>Account</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '160px' }}>Observed PF/ABV</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '140px' }}>Sample Temp</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '140px' }}>Tare Weight</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '140px' }}>Gross Weight</th>
 <th className="px-4 py-3 text-center text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '60px' }}>OR</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '140px' }}>Observed Volume</th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase bg-base/30 whitespace-nowrap" style={{ minWidth: '140px' }}>Batch Temp</th>
 </tr>
 </thead>
 <tbody>
 <tr className="border-b border-border-subtle">
 {/* Distillate Type - Read-only from step 1 */}
 <td className="px-4 py-3 align-top">
 <div className="px-3 py-2 text-sm border border-border rounded bg-base/30 text-txt-secondary" style={{ minWidth: '160px' }}>
 {step3Data.distillateType || getDistillateTypeFromStep1() || '-'}
 </div>
 </td>

 {/* Internal Spirit Type */}
 <td className="px-4 py-3 align-top">
 <select
 value={step3Data.internalSpiritType}
 onChange={(e) => handleStep3InputChange('internalSpiritType', e.target.value)}
 disabled={loadingSpiritTypes}
                className="w-full px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20 disabled:bg-base/20 disabled:cursor-not-allowed"
 style={{ minWidth: '160px' }}
 >
 <option value="">
 {loadingSpiritTypes ? 'Loading...' : internalSpiritTypes.length === 0 ? 'No spirit types found' : 'Select...'}
 </option>
 {internalSpiritTypes.map((spiritType) => (
 <option key={spiritType.id} value={spiritType.id}>
 {spiritType.internalSpiritType || spiritType.name || 'Unnamed Spirit Type'}
 </option>
 ))}
 </select>
 </td>

 {/* Destination Tank */}
 <td className="px-4 py-3 align-top">
 <div className="space-y-1">
 <select
 value={step3Data.destinationTank}
 onChange={(e) => handleDestinationTankChange(e.target.value)}
 disabled={loadingTanks}
                className="w-full px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20 disabled:bg-base/20 disabled:cursor-not-allowed"
 style={{ minWidth: '180px' }}
 >
 <option value="">
 {loadingTanks ? 'Loading...' : tanks.length === 0 ? 'No tanks found' : 'Select Tank...'}
 </option>
 {tanks.map((tank) => (
 <option key={tank.id} value={tank.id}>
 {tank.name || 'Unnamed Tank'}
 </option>
 ))}
 </select>
 {selectedTank && (
 <div className="text-xs text-txt-muted mt-1">
 Blending Tank: {selectedTank.name || 'Unknown'} | Last Fill Date: {selectedTank.lastFillDate || 'N/A'}
 </div>
 )}
 </div>
 </td>

 {/* Account */}
 <td className="px-4 py-3 align-top">
 <select
 value={step3Data.account}
 onChange={(e) => handleStep3InputChange('account', e.target.value)}
 className="w-full px-3 py-2 text-sm border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 style={{ minWidth: '130px' }}
 >
 <option value="">Select...</option>
 <option value="production">production</option>
 <option value="storage">storage</option>
 <option value="processing bulk">processing bulk</option>
 </select>
 </td>

 {/* Observed PF/ABV */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="text"
 value={step3Data.observedPFABV}
 onChange={(e) => handleStep3InputChange('observedPFABV', e.target.value)}
 placeholder="PFABV"
                className="flex-1 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 style={{ minWidth: '80px' }}
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('observedPFABVUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 {step3Data.observedPFABVUnit}
 </button>
 </div>
 </td>

 {/* Sample Temp */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="number"
 value={step3Data.sampleTemp}
 onChange={(e) => handleStep3InputChange('sampleTemp', e.target.value)}
 step="0.1"
                className="w-20 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('sampleTempUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 °{step3Data.sampleTempUnit}
 </button>
 </div>
 </td>

 {/* Tare Weight */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="number"
 value={step3Data.tareWeight}
 onChange={(e) => handleStep3InputChange('tareWeight', e.target.value)}
 step="0.01"
                className="w-20 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('tareWeightUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 {step3Data.tareWeightUnit}
 </button>
 </div>
 </td>

 {/* Gross Weight */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="number"
 value={step3Data.grossWeight}
 onChange={(e) => handleStep3InputChange('grossWeight', e.target.value)}
 step="0.01"
                className="w-20 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('grossWeightUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 {step3Data.grossWeightUnit}
 </button>
 </div>
 </td>

 {/* OR Separator */}
 <td className="px-4 py-3 text-center align-top">
 <span className="text-txt-secondary font-semibold text-sm">OR</span>
 </td>

 {/* Observed Volume */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="number"
 value={step3Data.observedVolume}
 onChange={(e) => handleStep3InputChange('observedVolume', e.target.value)}
 step="0.01"
                className="w-20 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('observedVolumeUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 {step3Data.observedVolumeUnit}
 </button>
 </div>
 </td>

 {/* Batch Temp */}
 <td className="px-4 py-3 align-top">
 <div className="flex items-center gap-2">
 <input
 type="number"
 value={step3Data.batchTemp}
 onChange={(e) => handleStep3InputChange('batchTemp', e.target.value)}
 step="0.1"
                className="w-20 px-3 py-2 text-sm border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20 focus:ring-1 focus:ring-accent-gold/20"
 />
 <button
 type="button"
 onClick={() => handleStep3UnitToggle('batchTempUnit')}
 className="px-3 py-2 text-xs border border-border rounded bg-base/30 hover:bg-base/20 text-txt-secondary font-medium whitespace-nowrap"
 >
 °{step3Data.batchTempUnit}
 </button>
 </div>
 </td>
 </tr>
 </tbody>
 </table>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-3 pt-4 section-divider">
 <button
 type="submit"
 className="px-6 py-2.5 bg-accent-gold text-txt-inverse rounded-button transition-colors font-semibold"
 >
 Next
 </button>
 <button
 type="button"
 onClick={handleStep3Back}
 className="px-6 py-2.5 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors font-semibold"
 >
 Back
 </button>
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-2.5 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors font-semibold"
 >
 Cancel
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

 // Render Step 4
 if (currentStep === 4) {
 const totalYieldPG = calculateTotalYield()
 // Convert PG to ABV: ABV = PG / 2 (assuming 100 proof = 50% ABV)
 const totalYieldABV = totalYieldPG / 2
 const yieldDisplay = step4Data.yieldUnit === 'PG' ? totalYieldPG.toFixed(2) : totalYieldABV.toFixed(2)
 
 return (
 <div className="w-full mx-auto px-2 sm:px-4 lg:px-6 py-6">
 {/* Header Section */}
 <div className="mb-4 text-center">
 <div className="flex items-center justify-center gap-2 mb-2">
 <h1 className="page-header-title">
 Distillation Run: Step 4 of 4
 </h1>
 <a href="#" className="text-accent-gold hover:text-accent-gold text-sm ml-4">
 Help
 </a>
 </div>
 <p className="text-txt-secondary text-lg mt-2">
 Clicking confirm below will finalize the distillation run, with these details:
 </p>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8 mx-auto max-w-4xl">
 <form onSubmit={handleStep4Submit} className="space-y-6">
 {/* Run Details Section */}
 <div className="space-y-4 pb-6 border-b border-border-subtle">
 <h2 className="text-base font-semibold text-txt-secondary mb-4">Run Details</h2>
 
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 {/* Total Amount Yield */}
 <div>
 <label className="block text-txt-muted text-sm font-medium mb-1">Total Amount Yield</label>
 <div className="flex items-center gap-3">
 <div className="text-txt-primary text-sm font-semibold">{yieldDisplay}</div>
 <div className="text-txt-muted text-sm">{step4Data.yieldUnit}</div>
 <button
 type="button"
 onClick={handleStep4YieldUnitToggle}
 className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
 step4Data.yieldUnit === 'PG' ? 'bg-accent-gold' : 'bg-raised'
 }`}
 >
 <span
 className={`inline-block h-4 w-4 transform rounded-full bg-raised transition-transform ${
 step4Data.yieldUnit === 'PG' ? 'translate-x-6' : 'translate-x-1'
 }`}
 />
 </button>
 </div>
 </div>

 {/* Timestamp */}
 <div>
 <label className="block text-txt-muted text-sm font-medium mb-1">Timestamp</label>
 <div className="text-txt-primary font-medium">{formData.timestamp}</div>
 </div>

 {/* Distillation Number */}
 <div>
 <label className="block text-txt-muted text-sm font-medium mb-1">Distillation Number</label>
 <div className="text-txt-primary font-medium">{formData.distillationNumber || '-'}</div>
 </div>

 {/* Lot Name */}
 <div>
 <label className="block text-txt-muted text-sm font-medium mb-1">Lot Name</label>
 <div className="text-txt-primary font-medium">{formData.lotName || '-'}</div>
 </div>

 {/* Internal Spirit Type */}
 <div className="md:col-span-2">
 <label className="block text-txt-muted text-sm font-medium mb-1">Internal Spirit Type</label>
 <div className="text-txt-primary font-medium">{getSelectedSpiritTypeName() || '-'}</div>
 </div>
 </div>
 </div>

 {/* Distillation Inputs Section */}
 <div className="pb-6 border-b border-border-subtle">
 <h2 className="text-base font-semibold text-txt-secondary mb-4">Distillation Inputs</h2>
 <div className="bg-base/30 p-4 rounded-button">
 <div className="text-txt-secondary whitespace-pre-line">{formatFermenterInputs() || 'No inputs'}</div>
 </div>
 </div>

 {/* Distillate Summary Section */}
 <div className="pb-6 border-b border-border-subtle">
 <h2 className="text-base font-semibold text-txt-secondary mb-4">Distillate Summary</h2>
 <div className="bg-base/30 p-4 rounded-button">
 <div className="text-txt-secondary mb-2">{formatDistillateSummary()}</div>
 <div className="text-txt-muted text-sm mt-2">Gauged: {formatGaugeDetails()}</div>
 </div>
 </div>

 {/* Notes Section */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">Notes</label>
 <textarea
 value={step4Data.notes}
 onChange={(e) => handleStep4InputChange('notes', e.target.value)}
 rows={4}
 className="w-full px-4 py-3 input-dark"
 placeholder="Enter any additional notes..."
 />
 </div>

 {/* Labor Hours Section */}
 <div>
 <label className="block text-txt-secondary font-semibold mb-2">Labor Hours</label>
 <input
 type="number"
 value={step4Data.laborHours}
 onChange={(e) => handleStep4InputChange('laborHours', e.target.value)}
 step="0.1"
 min="0"
 className="w-full px-4 py-3 input-dark"
 placeholder="Enter labor hours..."
 />
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-3 pt-4 section-divider">
 <button
 type="submit"
 className="px-6 py-2.5 bg-accent-gold text-txt-inverse rounded-button transition-colors font-semibold"
 >
 Submit
 </button>
 <button
 type="button"
 onClick={handleStep4Back}
 className="px-6 py-2.5 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors font-semibold"
 >
 Cancel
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

 // Render Step 2
 if (currentStep === 2) {
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8 text-center">
 <div className="flex items-center justify-center gap-2 mb-2">
 <h1 className="page-header-title">
 Distillation Run: Step 2 of 4
 </h1>
 <a href="#" className="text-accent-gold hover:text-accent-gold text-sm ml-4">
 Help
 </a>
 </div>
 </div>

 {/* Form Container - White Background */}
 <div className="form-container p-8">
 <form onSubmit={handleStep2Next} className="space-y-8">
 {/* Display Step 1 Data */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-border-subtle">
 <div>
 <label className="block text-txt-muted text-sm mb-1">Timestamp</label>
 <div className="text-txt-primary font-medium">{formData.timestamp}</div>
 </div>
 <div>
 <label className="block text-txt-muted text-sm mb-1">Internal Spirit Type</label>
 <div className="text-txt-primary font-medium">{getSelectedSpiritTypeName()}</div>
 </div>
 </div>

 {/* Fermenter Inputs Table */}
 <div>
 <h2 className="text-heading text-txt-secondary mb-6">Fermenter Name</h2>
 <div className="overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Fermenter Name</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Cooks</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Mash Bill</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Age</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Current Total Volume</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Volume Distilled</th>
 </tr>
 </thead>
 <tbody className="bg-raised divide-y divide-gray-200">
 {loadingFermenters ? (
 <tr>
 <td colSpan="6" className="px-4 py-8 text-center text-txt-muted">Loading fermenters...</td>
 </tr>
 ) : fermenterInputs.length === 0 ? (
 <tr>
 <td colSpan="6" className="px-4 py-8 text-center text-txt-muted">No fermenters found</td>
 </tr>
 ) : (
 fermenterInputs.map((input, index) => (
 <tr key={input.fermenterId} className="hover:bg-base/30">
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary font-medium">
 {input.fermenterName}
 </td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">
 {input.cookNumber || '-'}
 </td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">
 {input.mashBill}
 </td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">
 {input.age > 0 ? `${input.age} days` : '-'}
 </td>
 <td className="px-4 py-3 whitespace-nowrap text-sm">
 <div className="flex items-center gap-2">
 <span className="text-txt-primary">{formatNumber(input.currentTotalVolume)}</span>
 <span className="text-txt-muted text-xs">Gal</span>
 <label className="relative inline-flex items-center cursor-pointer">
 <input
 type="checkbox"
 checked={input.currentTotalVolumeEnabled}
 onChange={(e) => handleFermenterInputChange(index, 'currentTotalVolumeEnabled', e.target.checked)}
 className="sr-only peer"
 />
 <div className="w-11 h-6 bg-raised peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-green-500"></div>
 </label>
 </div>
 </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={input.volumeDistilled}
                      onChange={(e) => handleFermenterInputChange(index, 'volumeDistilled', e.target.value)}
                      step="0.01"
                      min="0"
                      className="w-24 px-2 py-1 border border-border rounded text-black focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                    />
 <span className="text-txt-muted text-xs">Gal</span>
 <button
 type="button"
 onClick={() => handleSetAllVolume(index)}
 className="px-2 py-1 bg-accent-gold text-txt-inverse text-xs rounded hover:bg-amber-800 transition-colors font-medium"
 >
 All
 </button>
 <label className="relative inline-flex items-center cursor-pointer">
 <input
 type="checkbox"
 checked={input.volumeDistilledEnabled}
 onChange={(e) => handleFermenterInputChange(index, 'volumeDistilledEnabled', e.target.checked)}
 className="sr-only peer"
 />
 <div className="w-11 h-6 bg-raised peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-green-500"></div>
 </label>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 </div>

 {/* Consumed Raw Material Lots Section */}
 <div className="pt-6 section-divider">
 <h2 className="text-heading text-txt-secondary mb-4">Consumed Raw Material Lots</h2>
 <p className="text-sm text-txt-muted mb-4">
 If 'Units Consumed' is red then you are consuming more units than are in inventory. This will impact cost accounting. You may use the 'Unit Multiplier' to quickly multiply all unit suggestions by a scale factor if required.
 </p>
 
 <div className="mb-6">
 <label className="block text-txt-secondary font-semibold mb-2">
 Unit Multiplier:
 </label>
 <input
 type="number"
 value={unitMultiplier}
 onChange={(e) => setUnitMultiplier(e.target.value)}
 step="0.01"
 min="0"
                className="w-32 px-4 py-2 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:ring-2 focus:border-accent-gold focus:ring-accent-gold/20"
 />
 </div>

 {/* Raw Materials Table */}
 <div className="mb-4">
 <div className="overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Material</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Lot # / Exp Date</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Warehouse</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Measurement Unit</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Inventory Units</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Units Consumed</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Cost / Unit</th>
 <th className="px-4 py-3 text-left text-xs font-medium text-txt-secondary uppercase tracking-wider">Total Cost</th>
 </tr>
 </thead>
 <tbody className="bg-raised divide-y divide-gray-200">
 {rawMaterials.length === 0 ? (
 <tr>
 <td colSpan="8" className="px-4 py-8 text-center text-txt-muted">No raw materials added yet</td>
 </tr>
 ) : (
 rawMaterials.map((material, index) => (
 <tr key={index} className="hover:bg-base/30">
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.material || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.lotNumber || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.warehouse || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{material.unit || '-'}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.inventoryUnits || 0)}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-red-400">{formatNumber(material.unitsConsumed || 0)}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.costPerUnit || 0)}</td>
 <td className="px-4 py-3 whitespace-nowrap text-sm text-txt-primary">{formatNumber(material.totalCost || 0)}</td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 </div>

 {/* Add Raw Material */}
 <div className="flex gap-4 items-center">
 <div className="relative flex-1 max-w-md">
 <select
 value={selectedRawMaterial}
 onChange={(e) => {
 console.log('[select] Changed to:', e.target.value)
 setSelectedRawMaterial(e.target.value)
 }}
 disabled={loadingRawMaterials}
                className="w-full px-4 py-2.5 border border-border rounded-button text-txt-primary bg-raised disabled:bg-base/20 disabled:cursor-not-allowed appearance-none"
 style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3E%3Cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem' }}
 >
 <option value="">
 {loadingRawMaterials ? 'Loading raw materials...' : availableRawMaterials.length === 0 ? 'No materials available' : 'Select a raw material...'}
 </option>
 {availableRawMaterials.length > 0 && availableRawMaterials.map((material) => (
 <option key={material.id} value={material.id}>
 {material.name || 'Unnamed Material'}
 </option>
 ))}
 </select>
 </div>
 <button
 type="button"
 onClick={handleAddRawMaterial}
 disabled={!selectedRawMaterial || loadingRawMaterials}
 className="px-4 py-2.5 bg-accent-gold text-txt-inverse rounded-button transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
 >
 Add Selected As Additional Material
 </button>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex justify-start gap-4 pt-6 section-divider">
 <button
 type="submit"
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-button transition-colors duration-150 font-semibold "
 >
 Next
 </button>
 <button
 type="button"
 onClick={handleStep2Back}
 className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold "
 >
 Back
 </button>
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-raised border-2 border-border text-txt-secondary rounded-button hover:bg-base/30 transition-colors duration-150 font-semibold "
 >
 Cancel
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

 // Render Step 1
 const distillateLabels = {
  createHearts: 'Hearts',
  createLowWines: 'Low Wines',
  createHeads: 'Heads',
  createTails: 'Tails',
  createFeints: 'Feints',
 }

 const inputSourceOptions = [
  { name: 'useFermenters', label: 'Fermenters', description: 'Pull from active fermentation cooks' },
  { name: 'useProductionTanks', label: 'Production tanks', description: 'Unfinished spirits in production' },
  { name: 'useStorageTanks', label: 'Storage tanks', description: 'Spirit held in storage' },
  { name: 'useProcessingTanks', label: 'Processing tanks', description: 'Spirit in processing' },
  { name: 'useBotanicals', label: 'Botanicals & blending', description: 'Botanicals or other blending ingredients' },
 ]

 return (
 <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
  <div className="mb-6">
   <p className="text-caption text-accent-gold uppercase tracking-widest mb-2">Production</p>
   <h1 className="page-header-title mb-4">Distillation Run</h1>
   <div className="flex items-center justify-between text-xs text-txt-muted mb-2">
    <span>Step 1 of 4</span>
    <span>Setup</span>
   </div>
   <div className="h-1.5 bg-raised rounded-full overflow-hidden border border-border-subtle">
    <div className="h-full w-1/4 bg-accent-gold rounded-full transition-all duration-300" />
   </div>
  </div>

  <div className="form-container p-6 sm:p-8">
   <form onSubmit={handleNext} className="space-y-8">
    {/* General Information */}
    <section>
     <h2 className="text-sm font-semibold text-txt-primary uppercase tracking-wide mb-4">General Information</h2>
     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
       <label className="label-dark">Timestamp</label>
       <div className="relative">
        <input
         type="text"
         name="timestamp"
         value={formData.timestamp}
         onChange={handleInputChange}
         className="w-full h-11 px-4 pr-10 py-0 input-dark"
        />
        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-txt-muted pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
       </div>
      </div>
      <div>
       <label className="label-dark">Internal Spirit Type</label>
       <select
        name="internalSpiritType"
        value={formData.internalSpiritType}
        onChange={handleInputChange}
        disabled={loadingSpiritTypes}
        className="w-full h-11 px-4 py-0 input-dark disabled:opacity-50 disabled:cursor-not-allowed"
       >
        <option value="">
         {loadingSpiritTypes ? 'Loading...' : internalSpiritTypes.length === 0 ? 'No spirit types found' : 'Choose type…'}
        </option>
        {internalSpiritTypes.map((spiritType) => (
         <option key={spiritType.id} value={spiritType.id}>
          {spiritType.internalSpiritType || spiritType.name || 'Unnamed Spirit Type'}
         </option>
        ))}
       </select>
      </div>
      <div>
       <label className="label-dark">Distillation Number</label>
       <input
        type="text"
        name="distillationNumber"
        value={formData.distillationNumber}
        onChange={handleInputChange}
        className="w-full h-11 px-4 py-0 input-dark"
       />
      </div>
      <div>
       <label className="label-dark">Lot Name</label>
       <input
        type="text"
        name="lotName"
        value={formData.lotName}
        onChange={handleInputChange}
        className="w-full h-11 px-4 py-0 input-dark"
       />
      </div>
      <div className="sm:col-span-2">
       <label className="label-dark">Notes</label>
       <textarea
        name="notes"
        value={formData.notes}
        onChange={handleInputChange}
        rows={3}
        className="textarea-dark min-h-[5rem]"
        placeholder="Optional run notes…"
       />
      </div>
     </div>
    </section>

    {/* Distillation Inputs */}
    <section className="pt-6 border-t border-border">
     <h2 className="text-sm font-semibold text-txt-primary uppercase tracking-wide mb-1">Distillation Inputs</h2>
     <p className="text-sm text-txt-muted mb-4">Select where this run will draw material from.</p>
     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {inputSourceOptions.map(({ name, label, description }) => {
       const checked = distillationInputs[name]
       return (
        <label
         key={name}
         className={`flex items-start gap-3 p-4 rounded-card border cursor-pointer transition-colors duration-150 ${
          checked
           ? 'border-accent-gold/60 bg-accent-gold/10 shadow-[inset_0_0_0_1px_rgba(212,175,55,0.15)]'
           : 'border-border bg-raised/40 hover:border-border-hover hover:bg-raised/70'
         }`}
        >
         <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={handleDistillationInputChange}
          className="mt-0.5 w-4 h-4 shrink-0 rounded border-border text-accent-gold focus:ring-accent-gold/30 focus:ring-offset-0"
         />
         <span className="min-w-0">
          <span className="block text-sm font-medium text-txt-primary">{label}</span>
          <span className="block text-xs text-txt-muted mt-0.5 leading-snug">{description}</span>
         </span>
        </label>
       )
      })}
     </div>
    </section>

    {/* Distillates */}
    <section className="pt-6 border-t border-border">
     <h2 className="text-sm font-semibold text-txt-primary uppercase tracking-wide mb-1">Distillates</h2>
     <p className="text-sm text-txt-muted mb-4">
      Choose cuts to collect and set collection tank quantity for each.
     </p>
     <div className="rounded-card border border-border overflow-hidden divide-y divide-border-subtle">
      <div className="hidden sm:grid sm:grid-cols-[1fr_auto] gap-4 px-4 py-2.5 bg-raised text-xs font-medium text-txt-muted uppercase tracking-wider">
       <span>Cut type</span>
       <span className="w-36 text-center">Tank qty</span>
      </div>
      {Object.entries(distillates).map(([key, value]) => (
       <div
        key={key}
        className={`grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 sm:gap-4 sm:items-center px-4 py-3 transition-colors ${
         value.enabled ? 'bg-accent-gold/5' : 'bg-surface/50'
        }`}
       >
        <label className="flex items-center gap-3 cursor-pointer min-h-[2.75rem]">
         <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => handleDistillateChange(key, 'enabled', e.target.checked)}
          className="w-4 h-4 shrink-0 rounded border-border text-accent-gold focus:ring-accent-gold/30 focus:ring-offset-0"
         />
         <span className="text-sm font-medium text-txt-primary">
          Create {distillateLabels[key]}
         </span>
        </label>
        <div className="flex items-center justify-between sm:justify-end gap-3 sm:w-36">
         <span className="text-xs text-txt-muted sm:hidden">Tank qty</span>
         <div className="flex items-center h-11 rounded-input border border-border bg-base overflow-hidden">
          <button
           type="button"
           onClick={() => handleTankQtyChange(key, -1)}
           disabled={!value.enabled}
           className="h-full w-9 flex items-center justify-center text-txt-muted hover:bg-raised hover:text-txt-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
           aria-label="Decrease tank quantity"
          >
           <span className="text-lg leading-none">−</span>
          </button>
          <input
           type="number"
           value={value.tankQty}
           onChange={(e) => handleDistillateChange(key, 'tankQty', e.target.value)}
           min="0"
           disabled={!value.enabled}
           className="w-12 h-full px-1 text-center text-sm text-txt-primary bg-transparent border-x border-border focus:outline-none focus:ring-1 focus:ring-inset focus:ring-accent-gold/40 disabled:opacity-40"
          />
          <button
           type="button"
           onClick={() => handleTankQtyChange(key, 1)}
           disabled={!value.enabled}
           className="h-full w-9 flex items-center justify-center text-txt-muted hover:bg-raised hover:text-txt-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
           aria-label="Increase tank quantity"
          >
           <span className="text-lg leading-none">+</span>
          </button>
         </div>
        </div>
       </div>
      ))}
     </div>
    </section>

    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-border">
     <button
      type="button"
      onClick={handleCancel}
      className="px-6 py-2.5 bg-transparent border border-border text-txt-secondary rounded-button hover:bg-raised transition-colors duration-150 font-semibold"
     >
      Cancel
     </button>
     <button
      type="submit"
      className="px-6 py-2.5 bg-accent-gold text-txt-inverse rounded-button hover:bg-accent-gold-light transition-colors duration-150 font-semibold"
     >
      Next
     </button>
    </div>
   </form>
  </div>
 </div>
 )
}

export default NewDistillation
