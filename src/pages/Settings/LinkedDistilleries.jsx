function LinkedDistilleries() {
 return (
 <div className="max-w-7xl mx-auto">
 <h1 className="page-header-title mb-6">Manage Linked Distilleries</h1>

 {/* Active Distillery */}
 <div className="bg-raised rounded-button border border-border p-6 mb-6">
 <div className="flex items-center mb-4">
 <label className="text-sm font-medium text-txt-secondary mr-4">Active Distillery</label>
 <span className="text-txt-primary"></span>
 </div>

 <p className="text-txt-secondary mb-6">
 Below are distilleries linked to your active distillery. You may click on a distillery name to manage the internal spirit type and raw material mapping to the linked distillery.
 </p>

 {/* Status Legend */}
 <div className="flex flex-wrap gap-6 text-sm">
 <div className="flex items-center">
 <svg className="w-5 h-5 text-txt-muted mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 <span className="text-txt-muted">Locked due to incomplete prerequisites.</span>
 </div>
 <div className="flex items-center">
 <svg className="w-5 h-5 text-accent-gold mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 <span className="text-txt-muted">Open for editing and not populated.</span>
 </div>
 <div className="flex items-center">
 <svg className="w-5 h-5 text-accent-gold mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span className="text-txt-muted">Open for editing but populated.</span>
 </div>
 </div>
 </div>
 </div>
 )
}

export default LinkedDistilleries
