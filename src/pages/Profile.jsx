function Profile() {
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
 Profile
 </h1>
 </div>

 {/* Profile Card */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border p-8 md:p-12 mb-6">
 
 <div className="relative">
 <div className="flex items-start gap-6 mb-8">
 <div className="h-24 w-24 rounded-full bg-raised border-4 border-border flex items-center justify-center flex-shrink-0">
 <svg className="h-12 w-12 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
 </svg>
 </div>
 <div className="flex-1">
 <h2 className="text-heading text-txt-primary mb-2">User Account</h2>
 <p className="text-txt-muted text-lg mb-4">user@distillery.com</p>
 <button className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold hover:">
 Edit Profile
 </button>
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <div className="p-6 rounded-card bg-raised border border-border-subtle">
 <h3 className="text-accent-gold font-semibold mb-2">Full Name</h3>
 <p className="text-txt-secondary">John Doe</p>
 </div>
 <div className="p-6 rounded-card bg-raised border border-border-subtle">
 <h3 className="text-accent-gold font-semibold mb-2">Email Address</h3>
 <p className="text-txt-secondary">user@distillery.com</p>
 </div>
 <div className="p-6 rounded-card bg-raised border border-border-subtle">
 <h3 className="text-accent-gold font-semibold mb-2">Role</h3>
 <p className="text-txt-secondary">Administrator</p>
 </div>
 <div className="p-6 rounded-card bg-raised border border-border-subtle">
 <h3 className="text-accent-gold font-semibold mb-2">Member Since</h3>
 <p className="text-txt-secondary">January 2024</p>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

export default Profile





