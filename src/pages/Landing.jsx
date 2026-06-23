// DESIGN NOTES
// 1. Clean centered layout, no animated glow circles or shimmer effects
// 2. Simple sign-in card with surface elevation
// 3. Lucide icons for feature cards
// 4. Restrained gold — only on CTA button and icon accents

import { useAuth } from '@gdnaio/cognito-auth'
import { FlaskConical, Cylinder, FileText } from 'lucide-react'

function Landing() {
 const { signIn, isAuthenticated } = useAuth()

 const handleSignIn = async () => {
 try {
 console.log('Sign in button clicked')
 console.log('signIn function:', signIn)
 console.log('isAuthenticated:', isAuthenticated)

 if (!signIn) {
 console.error('signIn function is not available')
 alert('Sign in is not configured. Please check your Cognito configuration.')
 return
 }

 // Check if required config is present
 const domain = import.meta.env.VITE_COGNITO_DOMAIN
 const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID
 const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID
 const redirectUri = import.meta.env.VITE_COGNITO_REDIRECT_URI

 console.log('Cognito config check:', {
 domain: domain ? '✓' : '✗',
 userPoolId: userPoolId ? '✓' : '✗',
 clientId: clientId ? '✓' : '✗',
 redirectUri: redirectUri ? '✓' : '✗',
 })

 if (!domain || !userPoolId || !clientId) {
 const missing = []
 if (!domain) missing.push('VITE_COGNITO_DOMAIN')
 if (!userPoolId) missing.push('VITE_COGNITO_USER_POOL_ID')
 if (!clientId) missing.push('VITE_COGNITO_CLIENT_ID')

 alert(`Cognito is not fully configured. Missing: ${missing.join(', ')}\n\nPlease set these in AWS Amplify environment variables.`)
 console.error('Missing Cognito configuration:', {
 domain: domain || 'NOT SET',
 userPoolId: userPoolId || 'NOT SET',
 clientId: clientId || 'NOT SET',
 redirectUri: redirectUri || 'NOT SET'
 })
 return
 }

 console.log('Calling signIn()...')
 await signIn()
 console.log('signIn() called successfully')
 } catch (error) {
 console.error('Error during sign in:', error)
 alert(`Sign in error: ${error.message || 'Unknown error. Check browser console for details.'}`)
 }
 }

 // If already authenticated, this shouldn't show, but just in case
 if (isAuthenticated) {
 return null
 }

 return (
 <div className="min-h-screen bg-base flex items-center justify-center p-6">
 <div className="max-w-md w-full">
 {/* Logo/Header */}
 <div className="text-center mb-10">
 <div className="inline-flex items-center gap-3 mb-4">
 <div className="p-2.5 rounded-card bg-surface border border-border">
 <FlaskConical size={24} className="text-accent-gold" />
 </div>
 </div>
 <h1 className="text-title text-txt-primary mb-1">Distillery Tracker</h1>
 <p className="text-body text-txt-muted">Distillery Management</p>
 </div>

 {/* Sign In Card */}
 <div className="bg-surface border border-border rounded-card p-8 mb-6">
 <h2 className="text-heading text-txt-primary text-center mb-2">Welcome</h2>
 <p className="text-body text-txt-secondary text-center mb-8">
 Sign in to access your distillery management system
 </p>

 <button
 onClick={handleSignIn}
 className="btn-primary w-full text-base py-3"
 >
 Sign In with AWS Cognito
 </button>
 </div>

 {/* Feature hints */}
 <div className="grid grid-cols-3 gap-3 mb-8">
 {[
 { icon: FlaskConical, label: 'Production Tracking' },
 { icon: Cylinder, label: 'Inventory Management' },
 { icon: FileText, label: 'TTB Reporting' },
 ].map((feature) => {
 const IconComp = feature.icon
 return (
 <div key={feature.label} className="text-center p-3 rounded-input bg-surface border border-border-subtle">
 <IconComp size={16} className="text-txt-muted mx-auto mb-1.5" />
 <p className="text-[11px] text-txt-muted leading-tight">{feature.label}</p>
 </div>
 )
 })}
 </div>

 {/* Footer */}
 <p className="text-center text-caption text-txt-muted">
 &copy; {new Date().getFullYear()} Distillery Tracker. All rights reserved.
 </p>
 </div>
 </div>
 )
}

export default Landing
