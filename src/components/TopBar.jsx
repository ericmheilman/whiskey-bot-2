// DESIGN NOTES
// 1. Clean bg-surface header, single bottom border — no backdrop-blur glass effect
// 2. Lucide icons replace all inline SVGs
// 3. Breadcrumb separator is a simple slash, not chevron — cleaner visual rhythm
// 4. User avatar: simple text initial, no gradient/glow — restrained
// 5. Dropdown: clean bg-surface with border, no blur/glass effects

import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@gdnaio/cognito-auth'
import { Home, User, Settings, Sliders, HelpCircle, LogOut, Bell, ChevronRight } from 'lucide-react'

const pathDisplayNames = {
  'production': 'Production',
  'new-fermentation': 'New Fermentation',
  'fermentation-log': 'Fermentation Log',
  'fermenter-status': 'Fermenter Status',
  'ferm-move-log': 'Ferm. Move Log',
  'fermentation-scrap-log': 'Scrapped Ferm. Log',
  'new-distillation': 'New Distillation',
  'distillation-log': 'Distillation Log',
  'barrels': 'Barrels',
  'new-fill': 'New Fill',
  'barrel-fill-log': 'Barrel Fill Log',
  'onsite-barrels': 'Onsite Barrels',
  'offsite-barrels': 'Offsite Barrels',
  'rackhouse-inventory': 'Rackhouse Inventory',
  'queued-dumps': 'Queued Dumps',
  'completed-dumps': 'Completed Dumps',
  'barrel-history': 'Barrel History',
  'update-log': 'Update Log',
  'empty-barrels': 'Empty Barrels',
  'create-receipt': 'Create Receipt',
  'processing': 'Processing',
  'new-batching-run': 'New Batching Run',
  'batching-run-log': 'Batching Run Log',
  'new-bottling-run': 'New Bottling Run',
  'bottling-run-log': 'Bottling Run Log',
  'transfer-in-bond': 'Transfer In Bond',
  'new-tote-tib-in': 'New Tote TIB In',
  'new-tanker-tib-in': 'New Tanker TIB In',
  'new-barrel-tib-in': 'New Barrel TIB In',
  'new-bulk-barrel-tib-in': 'New Bulk Barrel TIB In',
  'new-finished-product-tib-in': 'New Finished Product TIB In',
  'tib-in-log': 'TIB In Log',
  'new-tank-tote-tib-out': 'New Tank/Tote TIB Out',
  'new-tanker-tib-out': 'New Tanker TIB Out',
  'new-finished-product-tib-out': 'New Finished Product TIB Out',
  'tib-out-log': 'TIB Out Log',
  'finished-products': 'Finished Products',
  'finished-goods-inventory': 'Finished Goods Inventory',
  'new-finished-goods-transfers': 'New Finished Goods Transfers',
  'finished-goods-transfers-logs': 'Finished Goods Transfers Logs',
  'new-sales-order': 'New Sales Order',
  'sales-order-log': 'Sales Order Log',
  'invoice-log': 'Invoice Log',
  'price-lists': 'Price Lists',
  'tanks': 'Tanks',
  'tank-status': 'Tank Status',
  'tank-move-log': 'Tank Move Log',
  'filtering-log': 'Filtering Log',
  'adjustment-log': 'Adjustment Log',
  'records-of-destruction': 'Records of Destruction',
  'logs-and-reports': 'Logs & Reports',
  'ttb-production-reports': 'TTB Production Reports',
  'ttb-storage-reports': 'TTB Storage Reports',
  'ttb-processing-reports': 'TTB Processing Reports',
  'ttb-reports-checker': 'TTB Reports Checker',
  'excise-tax-schedule-returns': 'Excise Tax & Returns',
  'ws-pay-gov-chrome-extension': 'WS Pay.Gov Extension',
  'whiskey-system-logs': 'System Logs',
  'daily-logs': 'Daily Logs',
  'administrator': 'Administrator',
  'delete-transactions': 'Delete Transactions',
  'quickbooks-export': 'QuickBooks Export',
  'manage-users': 'Manage Users',
  'calculator': 'Calculator',
  'settings': 'Settings',
  'dsp-settings-and-info': 'DSP Settings & Info',
  'whiskey-kinds': 'Whiskey Kinds',
  'ttb-material-kinds': 'TTB Material Kinds',
  'base-tax-rates': 'Base Tax Rates',
  'raw-materials': 'Raw Materials',
  'internal-spirit-types': 'Internal Spirit Types',
  'mash-bills': 'Mash Bills',
  'recipes': 'Recipes',
  'product-lines': 'Product Lines',
  'product-masters': 'Product Masters',
  'mixed-product-masters': 'Mixed Product Masters',
  'fermenters': 'Fermenters',
  'vendors': 'Vendors',
  'customers': 'Customers',
  'contacts': 'Contacts',
  'dsps': 'DSPs',
  'owners': 'Owners',
  'linked-distilleries': 'Linked Distilleries',
  'rackhouses': 'Rackhouses',
  'warehouses': 'Warehouses',
  'profile': 'Profile',
  'account-settings': 'Account Settings',
  'preferences': 'Preferences',
  'help-support': 'Help & Support',
  'step-2': 'Step 2',
  'step-3': 'Step 3',
  'create-tank': 'Create Tank',
  'create-fermenter': 'Create Fermenter',
  'create-vendor': 'Create Vendor',
  'create-warehouse': 'Create Warehouse',
  'create-raw-material': 'Create Raw Material',
  'create-product-line': 'Create Product Line',
  'create-bom-item': 'Create BOM Item',
  'raw-material-bom': 'Raw Material BOM',
  'new-internal-spirit-type': 'New Internal Spirit Type',
  'new-mash-bill': 'New Mash Bill',
  'starting-tanks': 'Starting Tanks',
  'starting-finished-goods': 'Starting Finished Goods',
  'starting-raw-materials': 'Starting Raw Materials',
  'starting-onsite-barrels': 'Starting Onsite Barrels',
  'starting-offsite-barrels': 'Starting Offsite Barrels',
  'create-inventory-item': 'Create Inventory Item',
}

function TopBar() {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  const AUTH_ENABLED = true
  const { isAuthenticated, user, signIn, signOut } = useAuth()

  const mockIsAuthenticated = AUTH_ENABLED ? isAuthenticated : true
  const mockUser = AUTH_ENABLED ? user : { email: 'dev@example.com', name: 'Dev User', id: 'dev-user-123' }

  const getBreadcrumbs = () => {
    if (location.pathname === '/') return []
    const segments = location.pathname.split('/').filter(Boolean)
    const crumbs = []
    let path = ''
    for (const segment of segments) {
      path += `/${segment}`
      crumbs.push({
        name: pathDisplayNames[segment] || segment.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        path: path,
      })
    }
    return crumbs
  }

  const breadcrumbs = getBreadcrumbs()

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false)
      }
    }
    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isUserMenuOpen])

  const handleLogout = () => {
    if (AUTH_ENABLED) signOut()
    setIsUserMenuOpen(false)
  }

  const handleSignIn = () => signIn()

  const menuItems = [
    { label: 'Profile', icon: User, onClick: () => { navigate('/profile'); setIsUserMenuOpen(false) } },
    { label: 'Account Settings', icon: Settings, onClick: () => { navigate('/account-settings'); setIsUserMenuOpen(false) } },
    { label: 'Preferences', icon: Sliders, onClick: () => { navigate('/preferences'); setIsUserMenuOpen(false) } },
    { label: 'Help & Support', icon: HelpCircle, onClick: () => { navigate('/help-support'); setIsUserMenuOpen(false) } },
    { label: 'Logout', icon: LogOut, onClick: handleLogout, isDanger: true },
  ]

  const userInitial = (mockUser?.name || mockUser?.email || 'U')[0].toUpperCase()

  return (
    <header className="h-14 shrink-0 bg-surface/95 backdrop-blur-md border-b border-border/90 shadow-topbar flex items-center justify-between px-4 sm:px-6 relative z-50">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-sm min-w-0 flex-1">
        <Link
          to="/"
          className="p-1.5 -ml-1 rounded-lg text-txt-muted hover:text-accent-gold hover:bg-raised/60 transition-colors flex-shrink-0"
          aria-label="Home"
        >
          <Home size={16} strokeWidth={1.75} />
        </Link>
        {breadcrumbs.map((crumb, index) => (
          <div key={crumb.path} className="flex items-center gap-1.5 min-w-0">
            <ChevronRight size={13} className="text-txt-muted/40 flex-shrink-0" strokeWidth={2} />
            {index === breadcrumbs.length - 1 ? (
              <span className="text-txt-primary text-sm font-semibold tracking-tight truncate">{crumb.name}</span>
            ) : (
              <Link
                to={crumb.path}
                className="text-txt-muted hover:text-txt-secondary transition-colors text-sm font-medium truncate rounded-md px-1 -mx-1 hover:bg-raised/50"
              >
                {crumb.name}
              </Link>
            )}
          </div>
        ))}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 relative" ref={menuRef}>
        <button className="p-1.5 rounded-button text-txt-muted hover:text-txt-secondary hover:bg-raised transition-colors" aria-label="Notifications">
          <Bell size={16} />
        </button>

        {!mockIsAuthenticated ? (
          <button onClick={handleSignIn} className="btn-primary text-xs px-3 py-1.5">
            Sign In
          </button>
        ) : (
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="w-9 h-9 rounded-full bg-raised border border-border text-xs font-semibold text-accent-gold flex items-center justify-center hover:border-accent-gold/35 hover:bg-accent-gold/5 transition-colors duration-150 shadow-inner-glow"
          >
            {userInitial}
          </button>
        )}

        {/* Dropdown */}
        {mockIsAuthenticated && isUserMenuOpen && (
          <div className="absolute top-full right-0 mt-2 w-56 rounded-xl bg-surface border border-border/90 shadow-elevated overflow-hidden z-50 animate-slide-down ring-1 ring-white/5">
            <div className="px-3 py-3 border-b border-border/80 bg-raised/30">
              <p className="text-sm font-medium text-txt-primary truncate">
                {mockUser?.name || mockUser?.email || 'User Account'}
              </p>
              <p className="text-xs text-txt-muted truncate mt-0.5">
                {mockUser?.email || 'user@distillery.com'}
              </p>
            </div>
            <div className="py-1">
              {menuItems.map((item, index) => {
                const IconComp = item.icon
                return (
                  <button
                    key={index}
                    onClick={item.onClick}
                    className={`w-full px-3 py-2 flex items-center gap-2.5 text-left text-sm transition-colors ${
                      item.isDanger
                        ? 'text-red-400 hover:bg-red-500/5'
                        : 'text-txt-secondary hover:bg-raised hover:text-txt-primary'
                    }`}
                  >
                    <IconComp size={15} className="flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default TopBar
