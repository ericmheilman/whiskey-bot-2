// DESIGN NOTES
// 1. Clean placeholder page — no gradient text, no blur decorations
// 2. Simple surface card with icon and copy
// 3. Category badge uses restrained gold

import { Info } from 'lucide-react'

function Page({ title, category }) {
  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        {category && (
          <p className="text-caption text-accent-gold uppercase tracking-widest mb-2">{category}</p>
        )}
        <h1 className="text-title text-txt-primary">{title}</h1>
      </div>

      {/* Content Card */}
      <div className="bg-surface border border-border/90 rounded-xl p-6 md:p-8 shadow-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-raised/80 border border-border/60 flex-shrink-0">
            <Info size={18} className="text-txt-muted" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-heading text-txt-primary mb-2">Coming Soon</h2>
            <p className="text-body text-txt-secondary mb-2">
              The <span className="text-accent-gold font-medium">{title}</span> functionality is currently under development.
            </p>
            <p className="text-body text-txt-muted">
              This page will provide tools to help you manage your distillery operations. Check back soon for updates.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Page
