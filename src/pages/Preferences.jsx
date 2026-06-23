function Preferences() {
 return (
 <div className="max-w-4xl mx-auto">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 User Account
 </span>
 </div>
 <h1 className="text-title text-txt-primary mb-4">
 Preferences
 </h1>
 </div>

 {/* Preferences Sections */}
 <div className="space-y-6">
 {/* Display Settings */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-raised border border-border">
 <svg className="w-6 h-6 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Display Settings</h2>
 </div>
 <div className="space-y-4">
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">Theme</p>
 <p className="text-txt-muted text-sm">Dark mode (default)</p>
 </div>
 <div className="px-3 py-1 rounded-button bg-raised text-accent-gold text-sm font-medium">
 Dark
 </div>
 </div>
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">Items Per Page</p>
 <p className="text-txt-muted text-sm">Default number of items in data tables</p>
 </div>
 <select className="px-4 py-2 bg-raised border border-border rounded-button text-txt-primary focus:outline-none focus:border-accent-gold/50 focus:ring-1 focus:ring-accent-gold/20">
 <option value="25">25</option>
 <option value="50" selected>50</option>
 <option value="100">100</option>
 </select>
 </div>
 </div>
 </div>
 </div>

 {/* Notification Settings */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-raised border border-border-subtle">
 <svg className="w-6 h-6 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Notifications</h2>
 </div>
 <div className="space-y-4">
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">Email Notifications</p>
 <p className="text-txt-muted text-sm">Receive notifications via email</p>
 </div>
 <input type="checkbox" className="w-5 h-5 rounded text-accent-gold focus:ring-accent-gold" defaultChecked />
 </div>
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">System Alerts</p>
 <p className="text-txt-muted text-sm">Important system notifications</p>
 </div>
 <input type="checkbox" className="w-5 h-5 rounded text-accent-gold focus:ring-accent-gold" defaultChecked />
 </div>
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">Report Reminders</p>
 <p className="text-txt-muted text-sm">Reminders for scheduled reports</p>
 </div>
 <input type="checkbox" className="w-5 h-5 rounded text-accent-gold focus:ring-accent-gold" />
 </div>
 </div>
 </div>
 </div>

 {/* Data & Privacy */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-green-500/5 border border-green-500/30">
 <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Data & Privacy</h2>
 </div>
 <div className="space-y-4">
 <div className="flex items-center justify-between p-4 rounded-card bg-raised border border-border-subtle">
 <div>
 <p className="text-txt-primary font-medium mb-1">Data Export</p>
 <p className="text-txt-muted text-sm">Download your account data</p>
 </div>
 <button className="px-4 py-2 bg-accent-gold text-txt-inverse rounded-button transition-colors duration-150 font-medium">
 Export Data
 </button>
 </div>
 <div className="p-4 rounded-card bg-raised border border-border-subtle">
 <p className="text-txt-primary font-medium mb-2">Privacy Policy</p>
 <p className="text-txt-muted text-sm mb-4">Review how we handle your data and privacy.</p>
 <button className="text-accent-gold hover:text-accent-gold transition-colors font-medium">
 View Privacy Policy →
 </button>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

export default Preferences





