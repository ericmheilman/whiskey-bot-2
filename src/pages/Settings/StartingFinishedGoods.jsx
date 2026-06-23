import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function StartingFinishedGoods() {
 const userId = useUserId()
 const [selectedWarehouse, setSelectedWarehouse] = useState('')
 const [startMonth, setStartMonth] = useState('')
 const [inventoryData, setInventoryData] = useState({})

 // Product master names from the image
 const productMasters = [
 'Aged Rum',
 'Barrel Aged Gin',
 'Barrel Aged Bourbon',
 'Barrel Proof Bourbon',
 'Barrel Proof Bourbon (100)',
 'Barrel Proof Bourbon (120)',
 'Barrel Proof Bourbon (Vintage)',
 'Barrel Proof Corn Whiskey',
 'Barrel Proof Cream Bourbon',
 'Blue 80',
 'Blue 80 Gin',
 'Blue 80 Rye',
 'Blue 80 Vodka',
 'Bourbon',
 'Bourbon 375',
 'Bourbon Cream',
 'Cask Gin',
 'Cask Rye',
 'Cinnamon Spirits in Barrel Gin',
 'Classic Straight Rye M-1',
 'Corn Whiskey',
 'Dry Gin',
 'Gin',
 'Honey Spirit',
 'Liqueur Bourbon Barrel Gin',
 'Liqueur Gin',
 'Liqueur Gin 375',
 'MD Bourbon - Tetra Pak',
 'MD C-70 Rye',
 'MD Gin',
 'MD Rye',
 'Mocha Cream',
 'Peach Cream',
 'Pecan',
 'Pecan 375',
 'Seaport Vodka',
 'Seaport Vodka 375',
 'Seaport Temptation',
 'SG Gin',
 'Slum',
 'Sour Mash',
 'Sour Mash 100',
 'Sour Mash 120',
 'Spirits Not In New Barrels',
 'Single Malt 40',
 'Single Malt Bourbon',
 'Sweetwater Liqueur',
 'Whiskey Single Barrel Straight Bourbon',
 'Vodka',
 'Vodka 375',
 'Wheat 40 Whiskey',
 'White Peach Vodka',
 'Wildcat Rum',
 'Wine Barrel Aged Gin'
 ]

 // Sample warehouses
 const warehouses = [
 'Default Warehouse',
 'Main Warehouse',
 'Secondary Warehouse',
 'Cold Storage'
 ]

 const handleInventoryChange = (productName, field, value) => {
 setInventoryData(prev => ({
 ...prev,
 [productName]: {
 ...prev[productName],
 [field]: value
 }
 }))
 }

 const getInventoryValue = (productName, field) => {
 return inventoryData[productName]?.[field] || (field === 'value' ? '0.00' : '')
 }

 const currentDate = new Date().toLocaleDateString('en-US', { 
 year: 'numeric', 
 month: 'long', 
 day: 'numeric' 
 })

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
 <div>
 <h1 className="text-title text-txt-primary mb-2">
 Starting Finished Goods Inventory
 </h1>
 <p className="text-txt-muted text-sm">Date: {currentDate}</p>
 </div>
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

 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8">
 {/* Background decoration */}
 
 <div className="relative">
 {/* Warehouse Selection */}
 <div className="mb-8">
 <h2 className="text-heading text-txt-primary mb-4">Warehouse Inventory</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-semibold text-txt-secondary mb-2">
 This Type Warehouse
 </label>
 <select
 value={selectedWarehouse}
 onChange={(e) => setSelectedWarehouse(e.target.value)}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 >
 {warehouses.map((warehouse) => (
 <option key={warehouse} value={warehouse}>
 {warehouse}
 </option>
 ))}
 </select>
 </div>
 <div>
 <label className="block text-sm font-semibold text-txt-secondary mb-2">
 Default Warehouse
 </label>
 <select
 value={selectedWarehouse}
 onChange={(e) => setSelectedWarehouse(e.target.value)}
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150"
 >
 {warehouses.map((warehouse) => (
 <option key={warehouse} value={warehouse}>
 {warehouse}
 </option>
 ))}
 </select>
 </div>
 </div>
 </div>

 {/* Warehouse Inventory Table - Show when Default Warehouse is selected */}
 {selectedWarehouse === 'Default Warehouse' && (
 <div className="mb-8">
 <div className="overflow-x-auto rounded-card border border-border">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Product Master Name
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Starting Quantity/Gallons
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Starting Barrels
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Value ($)
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {productMasters.map((product) => (
 <tr key={product} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{product}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <input
 type="number"
 step="0.01"
 value={getInventoryValue(product, 'quantity')}
 onChange={(e) => handleInventoryChange(product, 'quantity', e.target.value)}
 className="w-32 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <input
 type="number"
 step="0.01"
 value={getInventoryValue(product, 'barrels')}
 onChange={(e) => handleInventoryChange(product, 'barrels', e.target.value)}
 className="w-32 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <input
 type="number"
 step="0.01"
 value={getInventoryValue(product, 'value')}
 onChange={(e) => handleInventoryChange(product, 'value', e.target.value)}
 className="w-32 px-3 py-2 bg-base border border-border rounded-button text-txt-primary text-sm"
 placeholder="0.00"
 />
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>

 {/* Disclaimer */}
 <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-card">
 <p className="text-yellow-300 text-sm">
 Transactions have already been applied to this account's starting inventory/gallons. All transactions must follow in order. Please use the reset feature in the Setup menu.
 </p>
 </div>
 </div>
 )}

 {/* Footer Status Messages */}
 <div className="mt-8 pt-6 border-t border-border flex flex-wrap gap-6 text-sm">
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
 <span className="text-txt-muted">Open for editing as not processed yet.</span>
 </div>
 <div className="flex items-center gap-2">
 <svg className="w-5 h-5 text-accent-gold flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span className="text-txt-muted">Open for editing but processed.</span>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

export default StartingFinishedGoods
