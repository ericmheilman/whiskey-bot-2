function AccountSettings() {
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
 Account Settings
 </h1>
 </div>

 {/* Settings Sections */}
 <div className="space-y-6">
 {/* Change Password */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-raised border border-border">
 <svg className="w-6 h-6 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Change Password</h2>
 </div>
 <div className="space-y-4">
 <div>
 <label className="block text-txt-secondary mb-2">Current Password</label>
 <input
 type="password"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary "
 placeholder="Enter current password"
 />
 </div>
 <div>
 <label className="block text-txt-secondary mb-2">New Password</label>
 <input
 type="password"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary "
 placeholder="Enter new password"
 />
 </div>
 <div>
 <label className="block text-txt-secondary mb-2">Confirm New Password</label>
 <input
 type="password"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary "
 placeholder="Confirm new password"
 />
 </div>
 <button className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold ">
 Update Password
 </button>
 </div>
 </div>
 </div>

 {/* Email Settings */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-raised border border-border-subtle">
 <svg className="w-6 h-6 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Email Settings</h2>
 </div>
 <div className="space-y-4">
 <div>
 <label className="block text-txt-secondary mb-2">Email Address</label>
 <input
 type="email"
 className="w-full px-4 py-3 bg-base border border-border rounded-card text-txt-primary "
 placeholder="user@distillery.com"
 defaultValue="user@distillery.com"
 />
 </div>
 <div className="flex items-center gap-3">
 <input type="checkbox" id="email-notifications" className="w-5 h-5 rounded text-accent-gold focus:ring-accent-gold" defaultChecked />
 <label htmlFor="email-notifications" className="text-txt-secondary">Receive email notifications</label>
 </div>
 <button className="px-6 py-3 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold ">
 Update Email
 </button>
 </div>
 </div>
 </div>

 {/* Security Settings */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 ">
 <div className="relative">
 <div className="flex items-center gap-3 mb-6">
 <div className="p-3 rounded-card bg-red-500/5 border border-red-500/30">
 <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 </div>
 <h2 className="text-heading text-txt-primary">Security</h2>
 </div>
 <div className="space-y-4">
 <div className="p-4 rounded-card bg-red-500/10 border border-red-500/20">
 <p className="text-red-400 font-semibold mb-2">Danger Zone</p>
 <p className="text-txt-muted text-sm mb-4">Permanently delete your account and all associated data.</p>
 <button className="px-6 py-2.5 btn-primary rounded-card transition-colors duration-150 font-semibold">
 Delete Account
 </button>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

export default AccountSettings





