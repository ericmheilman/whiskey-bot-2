import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'

function newEmptyLine () {
 return { internalSpiritTypeId: '', standardProofGallons: '' }
}

function EditRecipe () {
 const { id } = useParams()
 const navigate = useNavigate()
 const userId = useUserId()

 const [loading, setLoading] = useState(true)
 const [saving, setSaving] = useState(false)
 const [loadError, setLoadError] = useState(null)
 const [allTypes, setAllTypes] = useState([])
 const [recipeName, setRecipeName] = useState('')
 const [standardBatchSize, setStandardBatchSize] = useState('1')
 const [recipeLines, setRecipeLines] = useState([newEmptyLine()])

 const loadData = useCallback(async () => {
 if (!userId || !id) return
 setLoading(true)
 setLoadError(null)
 try {
 const [item, types] = await Promise.all([
 dynamoDBService.getItem('internal_spirit_types', { id }, userId),
 dynamoDBService.scanTable('internal_spirit_types', userId),
 ])
 if (!item) {
 setLoadError('Recipe not found or you do not have access.')
 setLoading(false)
 return
 }
 types.sort((a, b) => {
 const orderA = a.sortOrder || 999
 const orderB = b.sortOrder || 999
 if (orderA !== orderB) return orderA - orderB
 return (a.internalSpiritType || '').localeCompare(b.internalSpiritType || '')
 })
 setAllTypes(types)
 setRecipeName(item.internalSpiritType || 'Unnamed')
 const batch = item.standardBatchSize != null ? String(item.standardBatchSize) : '1'
 setStandardBatchSize(batch)
 const lines = Array.isArray(item.recipeLines) && item.recipeLines.length > 0
 ? item.recipeLines.map((l) => ({
 internalSpiritTypeId: l.internalSpiritTypeId || '',
 standardProofGallons:
 l.standardProofGallons != null ? String(l.standardProofGallons) : '',
 }))
 : [newEmptyLine()]
 setRecipeLines(lines)
 } catch (err) {
 console.error('Error loading recipe:', err)
 setLoadError(err.message || 'Failed to load recipe.')
 } finally {
 setLoading(false)
 }
 }, [userId, id])

 useEffect(() => {
 loadData()
 }, [loadData])

 const updateLine = (index, field, value) => {
 setRecipeLines((prev) => {
 const next = [...prev]
 next[index] = { ...next[index], [field]: value }
 return next
 })
 }

 const addLine = () => {
 setRecipeLines((prev) => [...prev, newEmptyLine()])
 }

 const removeLine = (index) => {
 setRecipeLines((prev) => (prev.length <= 1 ? [newEmptyLine()] : prev.filter((_, i) => i !== index)))
 }

 const handleSubmit = async (e) => {
 e.preventDefault()
 if (!userId || !id) {
 alert('You must be signed in to save.')
 return
 }
 setSaving(true)
 try {
 const existing = await dynamoDBService.getItem('internal_spirit_types', { id }, userId)
 if (!existing) {
 alert('Recipe not found or you do not have permission to update it.')
 return
 }
 const batchNum = parseFloat(standardBatchSize)
 if (Number.isNaN(batchNum) || batchNum <= 0) {
 alert('Standard batch size must be a positive number.')
 return
 }
 const cleanedLines = recipeLines
 .filter((line) => line.internalSpiritTypeId)
 .map((line) => {
 const name =
 allTypes.find((t) => t.id === line.internalSpiritTypeId)?.internalSpiritType || ''
 const pg = parseFloat(line.standardProofGallons)
 return {
 internalSpiritTypeId: line.internalSpiritTypeId,
 internalSpiritTypeName: name,
 standardProofGallons: Number.isNaN(pg) ? 0 : pg,
 }
 })
 const updated = {
 ...existing,
 standardBatchSize: batchNum,
 recipeLines: cleanedLines,
 updatedAt: new Date().toISOString(),
 }
 await dynamoDBService.putItem('internal_spirit_types', updated, userId)
 alert('Recipe saved successfully.')
 navigate('/settings/recipes')
 } catch (err) {
 console.error('Error saving recipe:', err)
 alert(`Failed to save recipe: ${err.message || err}`)
 } finally {
 setSaving(false)
 }
 }

 const handleCancel = () => {
 navigate('/settings/recipes')
 }

 if (!userId) {
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <p className="text-txt-secondary">You must be signed in to edit recipes.</p>
 </div>
 )
 }

 if (loading) {
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="text-txt-muted">Loading recipe…</div>
 </div>
 )
 }

 if (loadError) {
 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <p className="text-red-400 mb-4">{loadError}</p>
 <button
 type="button"
 onClick={() => navigate('/settings/recipes')}
 className="px-6 py-3 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-semibold"
 >
 Back to Recipes
 </button>
 </div>
 )
 }

 const componentOptions = allTypes.filter((t) => t.id !== id)

 return (
 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 <div className="mb-8">
 <span className="text-caption text-accent-gold uppercase tracking-widest">Settings</span>
 <h1 className="text-title text-txt-primary mb-2 mt-2">Edit recipe</h1>
 <p className="text-txt-secondary">
 <span className="font-medium text-txt-primary">{recipeName}</span>
 {' — '}standard batch size and component spirits (proof gallons) are stored with this internal spirit type.
 </p>
 </div>

 <form onSubmit={handleSubmit} className="space-y-8">
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 space-y-6">
 <div>
 <label htmlFor="standardBatchSize" className="block text-txt-primary font-semibold mb-3">
 Standard batch size
 </label>
 <input
 id="standardBatchSize"
 type="number"
 min="0.01"
 step="0.01"
 value={standardBatchSize}
 onChange={(e) => setStandardBatchSize(e.target.value)}
 required
 className="w-full max-w-xs px-4 py-3 bg-base border border-border rounded-card text-txt-primary"
 />
 <p className="text-txt-muted text-sm mt-2">
 Batch size unit is the same as used elsewhere for this product (for example gallons). Use Enter in fields inside this form to move focus; use Save recipe to persist.
 </p>
 </div>

 <div>
 <div className="flex items-center justify-between mb-4">
 <h2 className="text-heading text-txt-primary">Component internal spirit types</h2>
 <button
 type="button"
 onClick={addLine}
 className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold"
 >
 Add component
 </button>
 </div>
 <p className="text-txt-secondary text-sm mb-4">
 For each other spirit blended into this recipe, choose the internal spirit type and the standard proof gallons for one batch. Rows with no spirit selected are ignored when saving.
 </p>

 <div className="overflow-x-auto rounded-card border border-border-subtle">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Internal spirit type
 </th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Standard proof gallons
 </th>
 <th className="px-4 py-3 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider w-24">
 </th>
 </tr>
 </thead>
 <tbody className="divide-y divide-border-subtle">
 {recipeLines.map((line, index) => (
 <tr key={index}>
 <td className="px-4 py-3">
 <select
 value={line.internalSpiritTypeId}
 onChange={(e) => updateLine(index, 'internalSpiritTypeId', e.target.value)}
 className="w-full px-3 py-2 bg-base border border-border rounded-button text-txt-primary"
 >
 <option value="">Select…</option>
 {componentOptions.map((t) => (
 <option key={t.id} value={t.id}>
 {t.internalSpiritType || t.id}
 </option>
 ))}
 </select>
 </td>
 <td className="px-4 py-3">
 <input
 type="number"
 min="0"
 step="0.01"
 value={line.standardProofGallons}
 onChange={(e) => updateLine(index, 'standardProofGallons', e.target.value)}
 placeholder="0"
 className="w-full max-w-[10rem] px-3 py-2 bg-base border border-border rounded-button text-txt-primary"
 />
 </td>
 <td className="px-4 py-3">
 <button
 type="button"
 onClick={() => removeLine(index)}
 className="text-red-400 hover:text-red-300 text-sm font-medium"
 >
 Remove
 </button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 </div>

 <div className="flex items-center justify-end gap-4">
 <button
 type="button"
 onClick={handleCancel}
 className="px-6 py-3 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-semibold"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={saving}
 className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold disabled:opacity-50"
 >
 {saving ? 'Saving…' : 'Save recipe'}
 </button>
 </div>
 </form>
 </div>
 )
}

export default EditRecipe
