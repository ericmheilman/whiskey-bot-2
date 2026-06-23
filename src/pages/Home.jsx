// DESIGN NOTES
// 1. Lucide icons replace all inline SVGs
// 2. Clean surface cards, no gradients/glow/blur decorations
// 3. Restrained gold — only on icon accents and stat values
// 4. Simple border-based card distinction, no hover scale transforms

import { Link } from 'react-router-dom'
import { Package, FlaskConical, Cylinder, Settings2, BarChart3, FileText, Zap, ShieldCheck, TrendingUp, ArrowRight, Lightbulb } from 'lucide-react'

const quickLinks = [
 {
 name: 'Raw Materials',
 path: '/raw-materials',
 icon: Package,
 description: 'Manage receipts, inventory, and transactions',
 },
 {
 name: 'Production',
 path: '/production/new-fermentation',
 icon: FlaskConical,
 description: 'Track fermentation and distillation',
 },
 {
 name: 'Barrels',
 path: '/barrels/new-fill',
 icon: Cylinder,
 description: 'Monitor barrel fills and inventory',
 },
 {
 name: 'Processing',
 path: '/processing/new-batching-run',
 icon: Settings2,
 description: 'Batching, bottling, and case management',
 },
 {
 name: 'Finished Products',
 path: '/finished-products/finished-goods-inventory',
 icon: BarChart3,
 description: 'Inventory, transfers, and sales orders',
 },
 {
 name: 'TTB Reports',
 path: '/logs-and-reports/ttb-production-reports',
 icon: FileText,
 description: 'Compliance and regulatory reporting',
 },
]

const stats = [
 { label: 'Active Operations', value: '24/7', icon: Zap },
 { label: 'Compliance Ready', value: '100%', icon: ShieldCheck },
 { label: 'Data Accuracy', value: '99.9%', icon: TrendingUp },
]

function Home() {
 return (
 <div className="max-w-7xl mx-auto">
 {/* Hero Section */}
 <div className="mb-12">
 <p className="text-caption text-accent-gold uppercase tracking-widest mb-3">Distillery Management System</p>
 <h1 className="text-display text-txt-primary mb-3">
 Distillery Tracker
 </h1>
 <p className="text-body text-txt-secondary max-w-xl">
 Streamline your production workflow and ensure seamless TTB compliance with comprehensive tracking and reporting.
 </p>
 </div>

 {/* Stats Section */}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
 {stats.map((stat, index) => {
 const IconComp = stat.icon
 return (
 <div
 key={index}
 className="bg-surface border border-border/90 rounded-xl p-5 flex items-center gap-4 shadow-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
 >
 <div className="p-2.5 rounded-lg bg-raised/80 border border-border/60">
 <IconComp size={20} className="text-accent-gold" strokeWidth={1.75} />
 </div>
 <div>
 <div className="text-xl font-semibold text-txt-primary font-mono">{stat.value}</div>
 <div className="text-caption text-txt-muted">{stat.label}</div>
 </div>
 </div>
 )
 })}
 </div>

 {/* Quick Links Grid */}
 <div className="mb-12">
 <h2 className="text-heading text-txt-primary mb-5">Quick Access</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {quickLinks.map((link) => {
 const IconComp = link.icon
 return (
 <Link
 key={link.path}
 to={link.path}
 className="group bg-surface border border-border/90 rounded-xl p-5 shadow-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-accent-gold/25 hover:shadow-card-hover transition-all duration-200"
 >
 <div className="flex items-start justify-between mb-3">
 <div className="p-2.5 rounded-lg bg-raised/80 border border-border/50 group-hover:border-accent-gold/20 transition-colors duration-200">
 <IconComp size={18} className="text-txt-muted group-hover:text-accent-gold transition-colors duration-200" strokeWidth={1.75} />
 </div>
 <ArrowRight size={15} className="text-txt-muted/0 group-hover:text-accent-gold/80 transition-all duration-200 mt-0.5 -translate-x-0.5 group-hover:translate-x-0" />
 </div>
 <h3 className="text-sm font-semibold text-txt-primary mb-1 group-hover:text-accent-gold transition-colors duration-150">
 {link.name}
 </h3>
 <p className="text-caption text-txt-muted">
 {link.description}
 </p>
 </Link>
 )
 })}
 </div>
 </div>

 {/* Getting Started Section */}
 <div className="bg-surface border border-border/90 rounded-xl p-6 md:p-8 shadow-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
 <div className="flex items-center gap-3 mb-5">
 <div className="p-2.5 rounded-lg bg-accent-gold/10 border border-accent-gold/20">
 <Lightbulb size={18} className="text-accent-gold" strokeWidth={1.75} />
 </div>
 <h2 className="text-heading text-txt-primary">Getting Started</h2>
 </div>
 <p className="text-body text-txt-secondary mb-6 max-w-2xl">
 Navigate through the Distillery Tracker using the sidebar menu. Each section is organized to help you manage every aspect of your operations.
 </p>
 <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
 {[
 { step: '1', title: 'Sidebar Navigation', desc: 'Use the collapsible sidebar to access all features' },
 { step: '2', title: 'Category Expansion', desc: 'Click categories to view subcategories and pages' },
 { step: '3', title: 'Quick Links', desc: 'Jump to common sections using the cards above' },
 ].map((item) => (
 <div key={item.step} className="flex items-start gap-3 p-4 rounded-lg bg-raised/50 border border-border/70 hover:border-border-hover transition-colors duration-150">
 <div className="flex-shrink-0 w-6 h-6 rounded-full bg-accent-gold/15 flex items-center justify-center text-accent-gold font-semibold text-xs">
 {item.step}
 </div>
 <div>
 <h3 className="text-sm font-medium text-txt-primary mb-0.5">{item.title}</h3>
 <p className="text-caption text-txt-muted">{item.desc}</p>
 </div>
 </div>
 ))}
 </div>
 </div>
 </div>
 )
}

export default Home
