import { useCallback, useEffect, useState } from 'react'
import dynamoDBService, { hasDynamoDbCredentials } from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { clearDspProfileLocal, getDspProfileLocal, setDspProfileLocal } from '../../utils/dspLocalProfile'

const emptyForm = () => ({
  id: '',
  country: '',
  proprietorName: '',
  name: '',
  ein: '',
  dspNumber: '',
  address1: '',
  address2: '',
  city: '',
  state: '',
  zip: '',
  phone: '',
  plantAddressDifferent: false,
  plantAddress1: '',
  plantAddress2: '',
  plantCity: '',
  plantState: '',
  plantZip: '',
  timeZone: '',
  startMonth: ''
})

function dspToForm (dsp) {
  const base = emptyForm()
  if (!dsp || typeof dsp !== 'object') return base
  return {
    ...base,
    id: dsp.id || '',
    country: dsp.country || '',
    proprietorName: dsp.proprietorName || dsp.proprietor || '',
    name: dsp.name || dsp.doesBusinessAs || '',
    ein: dsp.ein || dsp.EIN || '',
    dspNumber: dsp.dspNumber || dsp.number || dsp.plantNumber || '',
    address1: dsp.address1 || dsp.street || dsp.billingAddress1 || '',
    address2: dsp.address2 || dsp.billingAddress2 || '',
    city: dsp.city || dsp.billingCity || '',
    state: dsp.state || dsp.region || dsp.billingState || '',
    zip: dsp.zip || dsp.postalCode || dsp.billingZip || '',
    phone: dsp.phone || '',
    plantAddressDifferent: dsp.plantAddressDifferent === true,
    plantAddress1: dsp.plantAddress1 || '',
    plantAddress2: dsp.plantAddress2 || '',
    plantCity: dsp.plantCity || '',
    plantState: dsp.plantState || '',
    plantZip: dsp.plantZip || '',
    timeZone: dsp.timeZone || '',
    startMonth: dsp.startMonth || ''
  }
}

function formToItem (form, existing) {
  const now = new Date().toISOString()
  const id = form.id || existing?.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `dsp-${Date.now()}`)
  return {
    ...(existing && typeof existing === 'object' ? existing : {}),
    id,
    country: form.country.trim(),
    proprietorName: form.proprietorName.trim(),
    name: form.name.trim(),
    ein: form.ein.trim(),
    dspNumber: form.dspNumber.trim(),
    address1: form.address1.trim(),
    address2: form.address2.trim(),
    city: form.city.trim(),
    state: form.state.trim(),
    zip: form.zip.trim(),
    phone: form.phone.trim(),
    plantAddressDifferent: form.plantAddressDifferent === true,
    plantAddress1: form.plantAddress1.trim(),
    plantAddress2: form.plantAddress2.trim(),
    plantCity: form.plantCity.trim(),
    plantState: form.plantState.trim(),
    plantZip: form.plantZip.trim(),
    timeZone: form.timeZone.trim(),
    startMonth: form.startMonth.trim(),
    updatedAt: now,
    createdAt: existing?.createdAt || now
  }
}

function pickPrimary (list) {
  if (!list?.length) return null
  return [...list].sort((a, b) => {
    const ta = new Date(a.updatedAt || 0).getTime()
    const tb = new Date(b.updatedAt || 0).getTime()
    return tb - ta
  })[0]
}

export default function DSPPlantProfileForm () {
  const userId = useUserId()
  const [sameShippingAddress, setSameShippingAddress] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [loadedRecord, setLoadedRecord] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveOk, setSaveOk] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoadError('')
    setLoading(true)
    try {
      const list = await dynamoDBService.scanTable('dsps', userId)
      let primary = pickPrimary(list)
      if (!primary) {
        const local = getDspProfileLocal(userId)
        if (local) {
          primary = local
          if (!hasDynamoDbCredentials()) {
            setLoadError('Using profile stored in this browser. Add AWS keys to your environment to sync to DynamoDB.')
          } else {
            setLoadError('No DSP row in DynamoDB yet; showing profile saved in this browser from a previous save.')
          }
        }
      }
      setLoadedRecord(primary)
      setForm(dspToForm(primary))
    } catch (e) {
      console.error('[DSPPlantProfile] load failed:', e)
      const local = getDspProfileLocal(userId)
      if (local) {
        setLoadedRecord(local)
        setForm(dspToForm(local))
        setLoadError(`Could not reach DynamoDB (${e.message || 'error'}). Showing data saved in this browser.`)
      } else {
        setLoadError(e.message || 'Could not load DSP profile.')
        setLoadedRecord(null)
        setForm(emptyForm())
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setSaveOk('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!userId) {
      setSaveError('Sign in to save your DSP profile.')
      return
    }
    setSaving(true)
    setSaveError('')
    setSaveOk('')
    const item = formToItem(form, loadedRecord)
    try {
      if (!hasDynamoDbCredentials()) {
        setDspProfileLocal(userId, item)
        setLoadedRecord(item)
        setForm(dspToForm(item))
        setSaveOk(
          'Saved in this browser only. Set VITE_AWS_ACCESS_KEY_ID and VITE_AWS_SECRET_ACCESS_KEY (and restart the dev server) so data syncs to DynamoDB and across devices.'
        )
        return
      }
      await dynamoDBService.putItem('dsps', item, userId)
      clearDspProfileLocal(userId)
      setLoadedRecord(item)
      setForm(dspToForm(item))
      setSaveOk('Saved. TTB production reports will use this plant information.')
    } catch (err) {
      console.error('[DSPPlantProfile] save failed:', err)
      try {
        setDspProfileLocal(userId, item)
        setLoadedRecord(item)
        setForm(dspToForm(item))
        setSaveError('')
        setSaveOk(
          `Cloud save failed (${err.message || 'error'}). Your entries were saved in this browser only; TTB reports on this device will use them.`
        )
      } catch (localErr) {
        setSaveError(err.message || 'Save failed.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleClear = () => {
    setForm(emptyForm())
    setSaveOk('')
    setSaveError('')
  }

  if (!userId) {
    return (
      <div className="bg-raised rounded-button border border-border p-6 text-txt-secondary">
        Sign in to view and edit your DSP / plant profile used on TTB reports.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="bg-raised rounded-button border border-border p-6 text-txt-muted">
        Loading DSP profile…
      </div>
    )
  }

  return (
    <form className="bg-raised rounded-button border border-border p-6" onSubmit={handleSubmit}>
      {loadError && (
        <p className="mb-4 text-sm text-red-400" role="alert">
          {loadError}
        </p>
      )}
      <p className="mb-4 text-sm text-txt-secondary">
        These fields populate the TTB Form 5110.40 header (proprietor, EIN, plant number, location, and report month/year from the report you generate).
      </p>
      {!hasDynamoDbCredentials() && (
        <div
          className="mb-4 rounded border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm text-txt-secondary"
          role="status"
        >
          AWS credentials are not set in the app environment. Use <strong className="text-txt-primary">Save DSP profile</strong> below — data is stored in this browser and used for TTB reports here until you configure{' '}
          <code className="text-xs text-accent-gold">VITE_AWS_ACCESS_KEY_ID</code> and{' '}
          <code className="text-xs text-accent-gold">VITE_AWS_SECRET_ACCESS_KEY</code> (then restart <code className="text-xs">npm run dev</code> or redeploy).
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div>
          <h2 className="text-xl font-semibold text-accent-gold mb-4">DISTILLERY / TTB HEADER</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Country</label>
              <select
                value={form.country}
                onChange={(e) => setField('country', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              >
                <option value="">Select Country</option>
                <option value="US">United States of America</option>
                <option value="CA">Canada</option>
                <option value="UK">United Kingdom</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Name of proprietor</label>
              <input
                type="text"
                value={form.proprietorName}
                onChange={(e) => setField('proprietorName', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                placeholder="Legal entity on TTB permit"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Does business as (distillery name)</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                placeholder="Optional; stored as display name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">EIN (Employer ID)</label>
              <input
                type="text"
                value={form.ein}
                onChange={(e) => setField('ein', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                placeholder="e.g. 12-3456789"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">TTB DSP / plant number</label>
              <input
                type="text"
                value={form.dspNumber}
                onChange={(e) => setField('dspNumber', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
                placeholder="e.g. DSP-AL-20012"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Time zone</label>
              <select
                value={form.timeZone}
                onChange={(e) => setField('timeZone', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              >
                <option value="">Select Time Zone</option>
                <option value="America/New_York">(-05:00) America/New_York</option>
                <option value="America/Chicago">(-06:00) America/Chicago</option>
                <option value="America/Denver">(-07:00) America/Denver</option>
                <option value="America/Los_Angeles">(-08:00) America/Los_Angeles</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Fiscal start month</label>
              <input
                type="month"
                value={form.startMonth}
                onChange={(e) => setField('startMonth', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-accent-gold mb-4">PLANT LOCATION (TTB)</h2>
          <p className="text-xs text-txt-muted mb-3">
            Shown as &quot;Location of plant&quot; on the PDF. Use the bonded premises address.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Address line 1</label>
              <input
                type="text"
                value={form.address1}
                onChange={(e) => setField('address1', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Address line 2</label>
              <input
                type="text"
                value={form.address2}
                onChange={(e) => setField('address2', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setField('city', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">State / Region</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setField('state', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">ZIP / Postal</label>
              <input
                type="text"
                value={form.zip}
                onChange={(e) => setField('zip', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-txt-secondary mb-2">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20"
              />
            </div>

            <div className="pt-2 border-t border-border">
              <label className="flex items-center gap-2 text-sm text-txt-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.plantAddressDifferent}
                  onChange={(e) => setField('plantAddressDifferent', e.target.checked)}
                  className="w-4 h-4 text-accent-gold bg-raised border-border rounded focus:ring-accent-gold focus:ring-2"
                />
                Plant is at a different address (override for TTB location only)
              </label>
              {form.plantAddressDifferent && (
                <div className="mt-4 space-y-3 pl-1 border-l-2 border-accent-gold/30">
                  <input
                    type="text"
                    value={form.plantAddress1}
                    onChange={(e) => setField('plantAddress1', e.target.value)}
                    placeholder="Plant address line 1"
                    className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary text-sm"
                  />
                  <input
                    type="text"
                    value={form.plantAddress2}
                    onChange={(e) => setField('plantAddress2', e.target.value)}
                    placeholder="Plant address line 2"
                    className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={form.plantCity}
                      onChange={(e) => setField('plantCity', e.target.value)}
                      placeholder="City"
                      className="px-3 py-2 bg-raised border border-border rounded text-txt-primary text-sm"
                    />
                    <input
                      type="text"
                      value={form.plantState}
                      onChange={(e) => setField('plantState', e.target.value)}
                      placeholder="State"
                      className="px-3 py-2 bg-raised border border-border rounded text-txt-primary text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={form.plantZip}
                    onChange={(e) => setField('plantZip', e.target.value)}
                    placeholder="ZIP"
                    className="w-full px-3 py-2 bg-raised border border-border rounded text-txt-primary text-sm"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-accent-gold mb-4">SHIPPING</h2>
          <p className="text-txt-muted text-sm">
            {sameShippingAddress
              ? 'Marked same as plant address (not stored separately yet).'
              : 'Different shipping address can be added in a later update; TTB header always uses plant location in the middle column.'}
          </p>
          <div className="mt-4 flex items-center">
            <input
              type="checkbox"
              id="same-shipping-dsp"
              checked={sameShippingAddress}
              onChange={(e) => setSameShippingAddress(e.target.checked)}
              className="w-4 h-4 text-accent-gold bg-raised border-border rounded focus:ring-accent-gold focus:ring-2"
            />
            <label htmlFor="same-shipping-dsp" className="ml-2 text-sm text-txt-secondary">
              Shipping same as plant address
            </label>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-accent-gold text-txt-inverse rounded hover:bg-accent-gold-light transition-smooth font-medium disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save DSP profile'}
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="px-6 py-2 bg-gray-600 text-txt-secondary rounded hover:bg-base/300 transition-smooth font-medium"
        >
          Clear form
        </button>
        {saveOk && <span className="text-sm text-green-400">{saveOk}</span>}
        {saveError && (
          <span className="text-sm text-red-400" role="alert">
            {saveError}
          </span>
        )}
      </div>
    </form>
  )
}
