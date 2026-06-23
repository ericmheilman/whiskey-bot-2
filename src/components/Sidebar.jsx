// DESIGN NOTES
// 1. Clean surface (bg-surface) with single border — no gradients
// 2. Lucide icons replace inline SVGs — consistent weight/sizing
// 3. Tighter spacing: py-1.5 items, 13px subcategory text, clear indentation
// 4. Active state: subtle bg-raised + gold text, no left-border tricks
// 5. Reduced width from w-72 to w-64 for better content proportion

import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Home, FlaskConical, Cylinder, Settings2, ArrowLeftRight,
  Package, Container, FileText, Shield, Calculator, Sliders,
  ChevronRight, Menu, X
} from 'lucide-react'

const categoryIcons = {
  'Production': FlaskConical,
  'Barrels': Cylinder,
  'Processing': Settings2,
  'Transfer In Bond': ArrowLeftRight,
  'Finished Products': Package,
  'Tanks': Container,
  'Logs and Reports': FileText,
  'Administrator': Shield,
  'Calculator': Calculator,
  'Settings (DSP Info)': Sliders,
}

const navigation = [
  {
    name: 'Production',
    path: '/production',
    subcategories: [
      { name: 'New Fermentation', path: '/production/new-fermentation' },
      { name: 'Fermentation Log', path: '/production/fermentation-log' },
      { name: 'Fermenter Status', path: '/production/fermenter-status' },
      { name: 'Ferm. Move Log', path: '/production/ferm-move-log' },
      { name: 'Scrapped Ferm. Log', path: '/production/fermentation-scrap-log' },
      { name: 'New Distillation', path: '/production/new-distillation' },
      { name: 'Distillation Log', path: '/production/distillation-log' },
    ]
  },
  {
    name: 'Barrels',
    path: '/barrels',
    subcategories: [
      { name: 'New Fill', path: '/barrels/new-fill' },
      { name: 'Barrel Fill Log', path: '/barrels/barrel-fill-log' },
      { name: 'Onsite Barrels', path: '/barrels/onsite-barrels' },
      { name: 'Offsite Barrels', path: '/barrels/offsite-barrels' },
      { name: 'Rackhouse Inventory', path: '/barrels/rackhouse-inventory' },
      { name: 'Queued Dumps', path: '/barrels/queued-dumps' },
      { name: 'Completed Dumps', path: '/barrels/completed-dumps' },
      { name: 'Barrel History', path: '/barrels/barrel-history' },
      { name: 'Update Log', path: '/barrels/update-log' },
      { name: 'Empty Barrels', path: '/barrels/empty-barrels' },
    ]
  },
  {
    name: 'Processing',
    path: '/processing',
    subcategories: [
      { name: 'New Batching Run', path: '/processing/new-batching-run' },
      { name: 'Batching Run Log', path: '/processing/batching-run-log' },
      { name: 'New Bottling Run', path: '/processing/new-bottling-run' },
      { name: 'Bottling Run Log', path: '/processing/bottling-run-log' },
    ]
  },
  {
    name: 'Transfer In Bond',
    path: '/transfer-in-bond',
    subcategories: [
      { name: 'New Tote TIB In', path: '/transfer-in-bond/new-tote-tib-in' },
      { name: 'New Tanker TIB In', path: '/transfer-in-bond/new-tanker-tib-in' },
      { name: 'New Barrel TIB In', path: '/transfer-in-bond/new-barrel-tib-in' },
      { name: 'New Bulk Barrel TIB In', path: '/transfer-in-bond/new-bulk-barrel-tib-in' },
      { name: 'New Finished Product TIB In', path: '/transfer-in-bond/new-finished-product-tib-in' },
      { name: 'TIB In Log', path: '/transfer-in-bond/tib-in-log' },
      { name: 'New Tank/Tote TIB Out', path: '/transfer-in-bond/new-tank-tote-tib-out' },
      { name: 'New Tanker TIB Out', path: '/transfer-in-bond/new-tanker-tib-out' },
      { name: 'New Finished Product TIB Out', path: '/transfer-in-bond/new-finished-product-tib-out' },
      { name: 'TIB Out Log', path: '/transfer-in-bond/tib-out-log' },
    ]
  },
  {
    name: 'Finished Products',
    path: '/finished-products',
    subcategories: [
      { name: 'Finished Goods Inventory', path: '/finished-products/finished-goods-inventory' },
      { name: 'New Finished Goods Transfers', path: '/finished-products/new-finished-goods-transfers' },
      { name: 'Finished Goods Transfers Logs', path: '/finished-products/finished-goods-transfers-logs' },
      { name: 'New Sales Order', path: '/finished-products/new-sales-order' },
      { name: 'Sales Order Log', path: '/finished-products/sales-order-log' },
      { name: 'Invoice Log', path: '/finished-products/invoice-log' },
      { name: 'Price Lists', path: '/finished-products/price-lists' },
    ]
  },
  {
    name: 'Tanks',
    path: '/tanks',
    subcategories: [
      { name: 'Tank Status', path: '/tanks/tank-status' },
      { name: 'Tank Move Log', path: '/tanks/tank-move-log' },
      { name: 'Filtering Log', path: '/tanks/filtering-log' },
      { name: 'Adjustment Log', path: '/tanks/adjustment-log' },
      { name: 'Records of Destruction', path: '/tanks/records-of-destruction' },
    ]
  },
  {
    name: 'Logs and Reports',
    path: '/logs-and-reports',
    subcategories: [
      { name: 'TTB Production Reports', path: '/logs-and-reports/ttb-production-reports' },
      { name: 'TTB Storage Reports', path: '/logs-and-reports/ttb-storage-reports' },
      { name: 'TTB Processing Reports', path: '/logs-and-reports/ttb-processing-reports' },
      { name: 'TTB Reports Checker', path: '/logs-and-reports/ttb-reports-checker' },
      { name: 'Excise Tax Schedule & Returns', path: '/logs-and-reports/excise-tax-schedule-returns' },
      { name: 'WS Pay.Gov Chrome Extension', path: '/logs-and-reports/ws-pay-gov-chrome-extension' },
      { name: 'Whiskey System Logs', path: '/logs-and-reports/whiskey-system-logs' },
      { name: 'Daily Logs', path: '/logs-and-reports/daily-logs' },
    ]
  },
  {
    name: 'Administrator',
    path: '/administrator',
    subcategories: [
      { name: 'Bulk Upload All', path: '/administrator/bulk-upload-all' },
      { name: 'Delete Transactions', path: '/administrator/delete-transactions' },
      { name: 'QuickBooks Export', path: '/administrator/quickbooks-export' },
      { name: 'Manage Users', path: '/administrator/manage-users' },
    ]
  },
  {
    name: 'Calculator',
    path: '/calculator',
    subcategories: []
  },
  {
    name: 'Settings (DSP Info)',
    path: '/settings',
    subcategories: [
      { name: 'DSP Settings and Info', path: '/settings/dsp-settings-and-info' },
      { name: 'Whiskey Kinds', path: '/settings/whiskey-kinds' },
      { name: 'TTB Material Kinds', path: '/settings/ttb-material-kinds' },
      { name: 'Base Tax Rates', path: '/settings/base-tax-rates' },
      { name: 'Raw Materials', path: '/settings/raw-materials' },
      { name: 'Internal Spirit Types', path: '/settings/internal-spirit-types' },
      { name: 'Mash Bills', path: '/settings/mash-bills' },
      { name: 'Recipes', path: '/settings/recipes' },
      { name: 'Product Lines', path: '/settings/product-lines' },
      { name: 'Product Masters', path: '/settings/product-masters' },
      { name: 'Mixed Product Masters', path: '/settings/mixed-product-masters' },
      { name: 'Fermenters', path: '/settings/fermenters' },
      { name: 'Tanks', path: '/settings/tanks' },
      { name: 'Vendors', path: '/settings/vendors' },
      { name: 'Customers', path: '/settings/customers' },
      { name: 'Contacts', path: '/settings/contacts' },
      { name: 'DSPs', path: '/settings/dsps' },
      { name: 'Owners', path: '/settings/owners' },
      { name: 'Linked Distilleries', path: '/settings/linked-distilleries' },
      { name: 'Rackhouses', path: '/settings/rackhouses' },
      { name: 'Warehouses', path: '/settings/warehouses' },
      { name: 'Starting Tanks', path: '/settings/starting-tanks' },
      { name: 'Starting Finished Goods', path: '/settings/starting-finished-goods' },
      { name: 'Starting Raw Materials', path: '/settings/starting-raw-materials' },
      { name: 'Starting Onsite Barrels', path: '/settings/starting-onsite-barrels' },
      { name: 'Starting Offsite Barrels', path: '/settings/starting-offsite-barrels' },
    ]
  },
]

function Sidebar() {
  const [expandedCategories, setExpandedCategories] = useState({})
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const shouldBeExpanded = (category) => {
      const exactMatch = category.subcategories.some(sub => location.pathname === sub.path)
      const pathMatch = category.subcategories.some(sub => location.pathname.startsWith(sub.path + '/'))
      const settingsMatch = category.name === 'Settings (DSP Info)' && location.pathname.startsWith('/settings/')
      return exactMatch || pathMatch || settingsMatch
    }

    const initialExpanded = {}
    navigation.forEach(category => {
      if (shouldBeExpanded(category)) {
        initialExpanded[category.name] = true
      }
    })
    setExpandedCategories(initialExpanded)
  }, [location.pathname])

  const toggleCategory = (categoryName) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryName]: !prev[categoryName]
    }))
  }

  const isActive = (path) => location.pathname === path

  const isSubcategoryActive = (subcategoryPath) => {
    const currentPath = location.pathname
    if (currentPath === subcategoryPath) return true
    if (currentPath.startsWith(subcategoryPath + '/')) return true
    const pathParts = subcategoryPath.split('/').filter(Boolean)
    const baseName = pathParts[pathParts.length - 1]
    const singularName = baseName.replace(/s$/, '')
    const createPattern = `/create-${singularName}`
    const editPattern = `/edit-${singularName}`
    return currentPath.includes(createPattern) || currentPath.includes(editPattern)
  }

  const isCategoryActive = (category) => {
    return category.subcategories.some(sub => isSubcategoryActive(sub.path))
  }

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-3.5 left-3 z-50 p-2.5 rounded-xl bg-surface/95 backdrop-blur-md border border-border/90 text-txt-secondary hover:text-txt-primary hover:bg-raised shadow-card transition-colors duration-150"
        aria-label="Toggle menu"
      >
        {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-surface/98 backdrop-blur-md border-r border-border/90 shadow-sidebar
          transform transition-transform duration-200 ease-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-full flex flex-col">
          {/* Brand */}
          <div className="px-5 pt-6 pb-5">
            <Link to="/" className="flex items-center gap-3.5 group" onClick={() => setIsMobileOpen(false)}>
              <div className="w-10 h-10 rounded-xl bg-accent-gold/12 border border-accent-gold/25 flex items-center justify-center shadow-inner-glow group-hover:border-accent-gold/40 transition-colors duration-200">
                <FlaskConical size={18} className="text-accent-gold" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-txt-primary tracking-tight leading-tight">Distillery Tracker</h2>
                <p className="text-[11px] text-txt-muted mt-0.5 tracking-wide uppercase">Operations</p>
              </div>
            </Link>
          </div>

          <div className="mx-4 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 custom-scrollbar">
            {/* Home Link */}
            <Link
              to="/"
              onClick={() => setIsMobileOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 mb-2
                ${isActive('/')
                  ? 'bg-raised text-accent-gold shadow-gold-subtle'
                  : 'text-txt-secondary hover:bg-raised/50 hover:text-txt-primary'
                }
              `}
            >
              <Home size={16} strokeWidth={isActive('/') ? 2 : 1.5} />
              <span className="text-sm font-medium">Home</span>
            </Link>

            {navigation.map((category) => {
              const shouldBeExpanded = (cat) => {
                const exactMatch = cat.subcategories.some(sub => location.pathname === sub.path)
                const pathMatch = cat.subcategories.some(sub => location.pathname.startsWith(sub.path + '/'))
                const settingsMatch = cat.name === 'Settings (DSP Info)' && location.pathname.startsWith('/settings/')
                return exactMatch || pathMatch || settingsMatch
              }
              const isExpanded = expandedCategories[category.name] || shouldBeExpanded(category)
              const hasSubcategories = category.subcategories.length > 0
              const categoryActive = isCategoryActive(category)
              const IconComponent = categoryIcons[category.name]

              return (
                <div key={category.name}>
                  {hasSubcategories ? (
                    <>
                      <button
                        onClick={() => toggleCategory(category.name)}
                        className={`
                          w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                          transition-colors duration-150 text-left group
                          ${categoryActive
                            ? 'bg-raised text-accent-gold shadow-gold-subtle'
                            : 'text-txt-secondary hover:bg-raised/50 hover:text-txt-primary'
                          }
                        `}
                      >
                        <IconComponent size={16} strokeWidth={categoryActive ? 2 : 1.5} className="flex-shrink-0" />
                        <span className="flex-1 text-sm font-medium truncate">{category.name}</span>
                        <ChevronRight
                          size={14}
                          className={`flex-shrink-0 transition-transform duration-200 ${
                            isExpanded ? 'rotate-90' : ''
                          } ${categoryActive ? 'text-accent-gold/60' : 'text-txt-muted'}`}
                        />
                      </button>
                      <div
                        className={`overflow-hidden transition-all duration-200 ease-out ${
                          isExpanded ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'
                        }`}
                      >
                        <div className="ml-[22px] mt-0.5 mb-1 space-y-0.5 border-l border-border/80 pl-3">
                          {category.subcategories.map((subcategory) => (
                            <Link
                              key={subcategory.path}
                              to={subcategory.path}
                              onClick={() => setIsMobileOpen(false)}
                              className={`
                                block px-2.5 py-1.5 rounded-md text-[13px] transition-colors duration-150
                                ${isSubcategoryActive(subcategory.path)
                                  ? 'bg-raised/90 text-accent-gold font-medium ring-1 ring-accent-gold/10'
                                  : 'text-txt-muted hover:bg-raised/40 hover:text-txt-secondary'
                                }
                              `}
                            >
                              {subcategory.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <Link
                      to={category.path}
                      onClick={() => setIsMobileOpen(false)}
                      className={`
                        flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 group
                        ${isActive(category.path)
                          ? 'bg-raised text-accent-gold shadow-gold-subtle'
                          : 'text-txt-secondary hover:bg-raised/50 hover:text-txt-primary'
                        }
                      `}
                    >
                      <IconComponent size={16} strokeWidth={isActive(category.path) ? 2 : 1.5} className="flex-shrink-0" />
                      <span className="text-sm font-medium">{category.name}</span>
                    </Link>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="px-5 py-3.5 border-t border-border/80 bg-base/20">
            <p className="text-[10px] text-txt-muted tracking-[0.18em] uppercase">v1.0</p>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-[2px] z-30 animate-fade-in"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  )
}

export default Sidebar
