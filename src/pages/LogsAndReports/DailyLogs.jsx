import { Link } from 'react-router-dom'

function DailyLogs() {
  // Define daily log items with their routes
  const dailyLogItems = [
    { name: 'Daily Log', path: '/logs-and-reports/daily-log' },
    { name: 'Daily Log Summary By Month', path: '/logs-and-reports/daily-log-summary-month' },
    { name: 'Daily Log Summary By Day Range', path: '/logs-and-reports/daily-log-summary-day-range' },
  ]

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Logs and Reports
          </span>
        </div>
        <h1 className="text-title text-txt-primary mb-6">
          Daily Logs
        </h1>
        <h2 className="text-xl font-semibold text-txt-secondary mb-4">
          Daily Logs of Operations
        </h2>
      </div>

      {/* Log List */}
      <div className="flex-1">
        <div className="space-y-2">
          {dailyLogItems.map((item, index) => (
            <div key={index}>
              <Link
                to={item.path}
                className="text-blue-400 hover:text-blue-300 underline transition-colors duration-150 text-base"
              >
                {item.name}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DailyLogs
