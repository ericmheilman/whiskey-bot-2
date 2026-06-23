import { useRef, useState } from 'react'
import dynamoDBService from '../../services/dynamodb'
import useUserId from '../../hooks/useUserId'
import { downloadBlankTtb5110Pdf } from '../../utils/downloadBlankTtbPdf'

function TTBStorageReports() {
  const userId = useUserId()
  const monthInputRef = useRef(null)
  const [reportingMonth, setReportingMonth] = useState(() => {
    // Default to current month in YYYY-MM format
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  })

  const [reportTypes, setReportTypes] = useState({
    domestic: true,
    puertoRican: false,
    virginIslands: false,
    otherImported: false
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  const handleCalendarIconClick = () => {
    const monthInput = monthInputRef.current
    if (!monthInput) return

    if (typeof monthInput.showPicker === 'function') {
      monthInput.showPicker()
      return
    }

    monthInput.focus()
    monthInput.click()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!reportingMonth) {
      setSubmitError('Select a reporting month before submitting.')
      setSubmitSuccess('')
      return
    }

    if (!userId) {
      setSubmitError('You must be signed in to generate a storage report.')
      setSubmitSuccess('')
      return
    }

    const selectedTypes = Object.entries(reportTypes)
      .filter(([, selected]) => selected)
      .map(([type]) => type)

    if (selectedTypes.length === 0) {
      setSubmitError('Select at least one report type.')
      setSubmitSuccess('')
      return
    }

    try {
      setIsSubmitting(true)
      setSubmitError('')
      setSubmitSuccess('')

      const timestamp = new Date().toISOString()
      const monthLabel = formatMonthDisplay(reportingMonth)

      await downloadBlankTtb5110Pdf(`storage-report-${reportingMonth}.pdf`)

      const reportId = `storage-report-${reportingMonth}-${Date.now()}`

      await dynamoDBService.putItem(
        'storage_reports',
        {
          id: reportId,
          reportMonth: reportingMonth,
          reportType: 'storage',
          selectedStorageTypes: selectedTypes,
          status: 'generated',
          generatedAt: timestamp
        },
        userId
      )

      setSubmitSuccess(`TTB Form 5110.40 downloaded for ${monthLabel}.`)
    } catch (error) {
      console.error('Failed to save storage report request:', error)
      setSubmitError(error.message || 'Could not generate storage report PDF. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReportTypeChange = (type) => {
    setReportTypes(prev => ({
      ...prev,
      [type]: !prev[type]
    }))
  }

  const formatMonthDisplay = (monthValue) => {
    if (!monthValue) return ''
    const [year, month] = monthValue.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1, 1)
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Logs and Reports
          </span>
        </div>
        <h1 className="text-title text-txt-primary mb-4">
          Storage Report: Select Report Period
        </h1>
        <p className="text-txt-secondary text-sm leading-relaxed max-w-3xl">
          The PDF Files will open in a new tab or browser window. Return to this window to continue using Whiskey Systems or to open different reports simultaneously.
        </p>
      </div>

      {/* Form Section */}
      <div className="flex-1">
        <form onSubmit={handleSubmit} className="max-w-2xl">
          {/* Reporting Month Selection */}
          <div className="mb-8">
            <label htmlFor="reportingMonth" className="block text-sm font-semibold text-txt-secondary mb-3">
              Reporting Month
            </label>
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  ref={monthInputRef}
                  type="month"
                  id="reportingMonth"
                  name="reportingMonth"
                  value={reportingMonth}
                  onChange={(e) => setReportingMonth(e.target.value)}
                  className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary transition-colors duration-150 pr-10"
                />
                <button
                  type="button"
                  onClick={handleCalendarIconClick}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-muted hover:text-accent-gold transition-colors duration-150"
                  aria-label="Open month picker"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
              <div className="text-txt-secondary text-sm">
                {formatMonthDisplay(reportingMonth)}
              </div>
            </div>
          </div>

          {/* Report Type Checkboxes */}
          <div className="mb-8">
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={reportTypes.domestic}
                  onChange={() => handleReportTypeChange('domestic')}
                  className="w-5 h-5 text-accent-gold bg-base border-border rounded focus:ring-accent-gold focus:ring-2 focus:ring-offset-0 cursor-pointer"
                />
                <span className="text-txt-primary font-medium group-hover:text-accent-gold transition-colors">
                  Domestic Spirits Report
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={reportTypes.puertoRican}
                  onChange={() => handleReportTypeChange('puertoRican')}
                  className="w-5 h-5 text-accent-gold bg-base border-border rounded focus:ring-accent-gold focus:ring-2 focus:ring-offset-0 cursor-pointer"
                />
                <span className="text-txt-primary font-medium group-hover:text-accent-gold transition-colors">
                  Puerto Rican Spirits Report
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={reportTypes.virginIslands}
                  onChange={() => handleReportTypeChange('virginIslands')}
                  className="w-5 h-5 text-accent-gold bg-base border-border rounded focus:ring-accent-gold focus:ring-2 focus:ring-offset-0 cursor-pointer"
                />
                <span className="text-txt-primary font-medium group-hover:text-accent-gold transition-colors">
                  Virgin Islands Spirits Report
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={reportTypes.otherImported}
                  onChange={() => handleReportTypeChange('otherImported')}
                  className="w-5 h-5 text-accent-gold bg-base border-border rounded focus:ring-accent-gold focus:ring-2 focus:ring-offset-0 cursor-pointer"
                />
                <span className="text-txt-primary font-medium group-hover:text-accent-gold transition-colors">
                  Other Imported Spirits Report
                </span>
              </label>
            </div>
          </div>

          {(submitError || submitSuccess) && (
            <div className="mb-6">
              {submitError && (
                <p className="text-sm text-red-400">{submitError}</p>
              )}
              {submitSuccess && (
                <p className="text-sm text-emerald-400">{submitSuccess}</p>
              )}
            </div>
          )}

          {/* Create Button */}
          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-accent-gold text-txt-primary rounded-card hover:bg-accent-gold-light transition-colors duration-150 font-semibold"
            >
              {isSubmitting ? 'Submitting...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TTBStorageReports
