import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function StartingTanks() {
 const userId = useUserId()
 const [startMonth, setStartMonth] = useState('2016-03')
 const [tankData, setTankData] = useState({})

 // Tank names from the image
 const tankNames = [
 'Barrel Tank',
 'Blending Tank',
 'cream tote',
 'cream tote',
 'T1',
 'T10',
 'T11',
 'T12',
 'T13',
 'T131',
 'T14',
 'T2',
 'T3',
 'T4',
 'T5',
 'T6',
 'T7',
 'T8',
 'T9',
 'Temporary Tank 73699425',
 'Tote 264'
 ]

 const [internalSpiritTypes, setInternalSpiritTypes] = useState([])
 const [accounts, setAccounts] = useState([])
 const [loading, setLoading] = useState(true)

 // Load internal spirit types and accounts from DynamoDB
 useEffect(() => {
 if (userId) {
 loadData()
 }
 }, [userId])

 const loadData = async () => {
 if (!userId) return
 try {
 setLoading(true)
 const [spiritTypes, accountsData] = await Promise.all([
 dynamoDBService.scanTable('internal_spirit_types', userId).catch(() => []),
 dynamoDBService.scanTable('accounts', userId).catch(() => [])
 ])
 setInternalSpiritTypes(spiritTypes.map(s => s.internalSpiritType || s.name || '').filter(Boolean))
 setAccounts(accountsData.map(a => a.name || a.accountName || '').filter(Boolean))
 } catch (err) {
 console.error('Error loading data:', err)
 } finally {
 setLoading(false)
 }
 }

 // Sub-types
 const subTypes = [
 'Hearts_or_Finished',
 'Low_Wines',
 'Feints',
 'Heads',
 'Tails'
 ]

 const handleTankDataChange = (tankName, field, value) => {
 setTankData(prev => ({
 ...prev,
 [tankName]: {
 ...prev[tankName],
 [field]: value
 }
 }))
 }

 const getTankValue = (tankName, field) => {
 if (field === 'subType') {
 return tankData[tankName]?.[field] || 'Hearts_or_Finished'
 }
 return tankData[tankName]?.[field] || ''
 }

 const getToggleValue = (tankName, field) => {
 return tankData[tankName]?.[field] || false
 }

 return (
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <h1 className="text-title text-txt-primary">
 Starting Tank Inventory
 </h1>
 <div>
 <label className="text-sm font-semibold text-txt-secondary mr-2">Start Month:</label>
 <input
 type="month"
 value={startMonth}
 onChange={(e) => setStartMonth(e.target.value)}
 className="px-4 py-2 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 />
 </div>
 </div>
 </div>

 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Tank Name
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Internal Spirit Type
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Concentration
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Amount
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Account
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Sub-Type
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Value($)
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {tankNames.map((tankName, index) => (
 <tr key={`${tankName}-${index}`} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{tankName}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <select
 value={getTankValue(tankName, 'internalSpiritType')}
 onChange={(e) => handleTankDataChange(tankName, 'internalSpiritType', e.target.value)}
 className="w-48 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 >
 <option value="">Select...</option>
 {internalSpiritTypes.map((type) => (
 <option key={type} value={type}>
 {type}
 </option>
 ))}
 </select>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="flex items-center gap-2">
 <input
 type="number"
 step="0.01"
 value={getTankValue(tankName, 'concentration')}
 onChange={(e) => handleTankDataChange(tankName, 'concentration', e.target.value)}
 className="w-24 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 <label className="relative inline-flex items-center cursor-pointer">
 <input
 type="checkbox"
 checked={getToggleValue(tankName, 'concentrationToggle')}
 onChange={(e) => handleTankDataChange(tankName, 'concentrationToggle', e.target.checked)}
 className="sr-only peer"
 />
 <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-gold/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-green-500"></div>
 </label>
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="flex items-center gap-2">
 <input
 type="number"
 step="0.01"
 value={getTankValue(tankName, 'amount')}
 onChange={(e) => handleTankDataChange(tankName, 'amount', e.target.value)}
 className="w-24 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 <label className="relative inline-flex items-center cursor-pointer">
 <input
 type="checkbox"
 checked={getToggleValue(tankName, 'amountToggle')}
 onChange={(e) => handleTankDataChange(tankName, 'amountToggle', e.target.checked)}
 className="sr-only peer"
 />
 <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-gold/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-raised after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-colors duration-150 peer-checked:bg-green-500"></div>
 </label>
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <select
 value={getTankValue(tankName, 'account')}
 onChange={(e) => handleTankDataChange(tankName, 'account', e.target.value)}
 className="w-40 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 >
 <option value="">Select...</option>
 {accounts.map((account) => (
 <option key={account} value={account}>
 {account}
 </option>
 ))}
 </select>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <select
 value={getTankValue(tankName, 'subType')}
 onChange={(e) => handleTankDataChange(tankName, 'subType', e.target.value)}
 className="w-48 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 >
 {subTypes.map((subType) => (
 <option key={subType} value={subType}>
 {subType}
 </option>
 ))}
 </select>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <input
 type="number"
 step="0.01"
 value={getTankValue(tankName, 'value')}
 onChange={(e) => handleTankDataChange(tankName, 'value', e.target.value)}
 className="w-32 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>

 {/* Informational Text */}
 <div className="mt-8 pt-6 border-t border-border p-6 bg-raised">
 <p className="text-txt-secondary mb-6 leading-relaxed">
 Transactions have already been applied to this account. To setup starting transactions, all transactions must first be reset. Please use the reset feature in the Setup menu.
 </p>

 {/* Footer Status Messages */}
 <div className="flex flex-wrap gap-6 text-sm">
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-txt-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 <span className="text-txt-muted">Locked due to incomplete prerequisites.</span>
 </div>
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-accent-gold flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 <span className="text-txt-muted">Open for editing and not populated.</span>
 </div>
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-accent-gold flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span className="text-txt-muted">Open for editing but populated.</span>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

export default StartingTanks
