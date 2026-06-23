import { useState, useEffect } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function WhiskeyKinds() {
 const userId = useUserId()
 const [whiskeyKinds, setWhiskeyKinds] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)

 // Load whiskey kinds from DynamoDB
 useEffect(() => {
 loadWhiskeyKinds()
 }, [])

 const loadWhiskeyKinds = async () => {
 if (!userId) {
 setError('You must be signed in to load whiskey kinds.')
 setLoading(false)
 return
 }
 try {
 setLoading(true)
 setError(null)
 const items = await dynamoDBService.scanTable('whiskey_kinds', userId)
 // Sort by rowNumber
 items.sort((a, b) => (a.rowNumber || 999) - (b.rowNumber || 999))
 
 // If no items in DB, initialize with default data
 if (items.length === 0) {
 const defaultKinds = [
 { id: crypto.randomUUID(), typeName: 'Bourbon', rowNumber: 1 },
 { id: crypto.randomUUID(), typeName: 'Corn', rowNumber: 2 },
 { id: crypto.randomUUID(), typeName: 'Rye', rowNumber: 3 },
 { id: crypto.randomUUID(), typeName: 'Light', rowNumber: 4 },
 { id: crypto.randomUUID(), typeName: 'Wheat', rowNumber: 5 },
 { id: crypto.randomUUID(), typeName: '—', rowNumber: 6 },
 { id: crypto.randomUUID(), typeName: '—', rowNumber: 7 },
 { id: crypto.randomUUID(), typeName: '—', rowNumber: 8 },
 ]
 // Save default kinds to DB
 for (const kind of defaultKinds) {
 await dynamoDBService.putItem('whiskey_kinds', {
 ...kind,
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString(),
 }, userId)
 }
 setWhiskeyKinds(defaultKinds)
 } else {
 setWhiskeyKinds(items)
 }
 } catch (err) {
 console.error('Error loading whiskey kinds:', err)
 setError(err.message)
 // Fallback to hardcoded data if DB fails
 setWhiskeyKinds([
 { id: '1', typeName: 'Bourbon', rowNumber: 1 },
 { id: '2', typeName: 'Corn', rowNumber: 2 },
 { id: '3', typeName: 'Rye', rowNumber: 3 },
 { id: '4', typeName: 'Light', rowNumber: 4 },
 { id: '5', typeName: 'Wheat', rowNumber: 5 },
 { id: '6', typeName: '—', rowNumber: 6 },
 { id: '7', typeName: '—', rowNumber: 7 },
 { id: '8', typeName: '—', rowNumber: 8 },
 ])
 } finally {
 setLoading(false)
 }
 }

 const handleEdit = (whiskeyKind) => {
 // TODO: Implement edit functionality - could open a modal or navigate to edit page
 console.log('Edit whiskey kind:', whiskeyKind)
 // For now, allow inline editing or show a modal
 const newName = prompt('Enter new type name:', whiskeyKind.typeName || '')
 if (newName !== null && newName !== whiskeyKind.typeName) {
 updateWhiskeyKind(whiskeyKind.id, { ...whiskeyKind, typeName: newName })
 }
 }

 const handleDetails = (whiskeyKind) => {
 // TODO: Implement details view - could show a modal with more information
 console.log('View details for whiskey kind:', whiskeyKind)
 alert(`Whiskey Kind Details:\n\nType Name: ${whiskeyKind.typeName || '—'}\nRow Number: ${whiskeyKind.rowNumber}`)
 }

 const updateWhiskeyKind = async (id, updatedData) => {
 if (!userId) {
 alert('You must be signed in to update whiskey kinds.')
 return
 }
 try {
 await dynamoDBService.putItem('whiskey_kinds', {
 ...updatedData,
 updatedAt: new Date().toISOString(),
 }, userId)
 loadWhiskeyKinds() // Reload the list
 } catch (err) {
 console.error('Error updating whiskey kind:', err)
 alert(`Failed to update whiskey kind: ${err.message}`)
 }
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
 <h1 className="text-title text-txt-primary">
 Whiskey Kinds
 </h1>
 </div>

 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Type Name
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Row Number
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Actions
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {loading ? (
 <tr>
 <td colSpan="3" className="px-6 py-4 text-center text-txt-muted">
 Loading whiskey kinds...
 </td>
 </tr>
 ) : error ? (
 <tr>
 <td colSpan="3" className="px-6 py-4 text-center text-red-400">
 Error: {error}
 </td>
 </tr>
 ) : whiskeyKinds.length === 0 ? (
 <tr>
 <td colSpan="3" className="px-6 py-4 text-center text-txt-muted">
 No whiskey kinds found.
 </td>
 </tr>
 ) : (
 whiskeyKinds.map((item) => (
 <tr key={item.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">
 {item.typeName === '—' || !item.typeName ? (
 <span className="text-txt-muted">—</span>
 ) : (
 item.typeName
 )}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-secondary">{item.rowNumber}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 {/* Show Edit and Details links for rows 5-8 (Wheat and empty rows) */}
 {item.rowNumber >= 5 ? (
 <div className="flex items-center gap-4">
 <button
 onClick={() => handleEdit(item)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Edit
 </button>
 <span className="text-txt-muted">|</span>
 <button
 onClick={() => handleDetails(item)}
 className="text-accent-gold hover:text-accent-gold transition-colors duration-150 font-medium"
 >
 Details
 </button>
 </div>
 ) : (
 <span className="text-txt-muted">—</span>
 )}
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>

 {/* Footer Status Messages */}
 <div className="mt-8 pt-6 border-t border-border flex flex-wrap gap-6 text-sm px-6 pb-6 bg-raised">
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
 )
}

export default WhiskeyKinds
