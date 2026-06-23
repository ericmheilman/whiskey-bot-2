import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gdnaio/cognito-auth'

export default function AuthCallback() {
 const { handleRedirectCallback, isAuthenticated, user } = useAuth()
 const navigate = useNavigate()
 const [error, setError] = useState(null)
 const [status, setStatus] = useState('Processing callback...')

 useEffect(() => {
 let mounted = true
 
 const processCallback = async () => {
 try {
 console.log('=== AUTH CALLBACK START ===')
 console.log('URL:', window.location.href)
 console.log('Initial isAuthenticated:', isAuthenticated)
 console.log('Initial user:', user)
 
 setStatus('Processing callback...')
 await handleRedirectCallback()
 console.log('Callback processed, waiting for auth state...')
 
 // Wait for auth state to update - poll multiple times
 let attempts = 0
 const maxAttempts = 15
 const checkInterval = 400
 
 const checkAuth = setInterval(() => {
 if (!mounted) {
 clearInterval(checkAuth)
 return
 }
 
 attempts++
 console.log(`Auth check attempt ${attempts}/${maxAttempts}`)
 
 // Re-check from the hook (will get latest value on next render)
 // We'll use a separate effect to watch for changes
 if (attempts >= maxAttempts) {
 clearInterval(checkAuth)
 console.warn('⚠️ Auth state did not update after callback, navigating anyway')
 setStatus('Redirecting...')
 window.history.replaceState({}, '', '/')
 navigate('/', { replace: true })
 }
 }, checkInterval)
 
 // Cleanup
 return () => {
 clearInterval(checkAuth)
 }
 } catch (err) {
 console.error('❌ Auth callback error:', err)
 setError(err.message || 'Authentication failed')
 setStatus('Error: ' + (err.message || 'Authentication failed'))
 // Still clear URL and navigate
 window.history.replaceState({}, '', '/')
 setTimeout(() => {
 if (mounted) {
 navigate('/', { replace: true })
 }
 }, 3000)
 }
 }

 processCallback()
 
 return () => {
 mounted = false
 }
 }, [handleRedirectCallback, navigate])

 // Separate effect to watch for auth state changes and redirect when ready
 useEffect(() => {
 if (isAuthenticated || user) {
 console.log('✅ Authentication confirmed! Redirecting...')
 setStatus('Authentication successful!')
 window.history.replaceState({}, '', '/')
 // Use replace to avoid back button issues
 navigate('/', { replace: true })
 }
 }, [isAuthenticated, user, navigate])

 // Fallback: If auth doesn't update after 5 seconds, force reload
 useEffect(() => {
 const fallbackTimer = setTimeout(() => {
 if (!isAuthenticated && !user) {
 console.warn('⚠️ Auth state not updated after 5s, checking localStorage and reloading...')
 // Check if tokens exist in localStorage
 const hasTokens = Object.keys(localStorage).some(key => 
 key.includes('cognito') || key.includes('token') || key.includes('auth')
 )
 if (hasTokens) {
 console.log('Tokens found in localStorage, forcing page reload...')
 window.location.href = '/'
 } else {
 console.error('No tokens found, authentication may have failed')
 setError('Authentication failed - no tokens found')
 }
 }
 }, 5000)

 return () => clearTimeout(fallbackTimer)
 }, [isAuthenticated, user])

 if (error) {
 return (
 <div className="flex items-center justify-center min-h-screen bg-base">
 <div className="text-center">
 <div className="text-red-400 mb-4">⚠️ {error}</div>
 <p className="text-txt-secondary">Redirecting...</p>
 </div>
 </div>
 )
 }

 return (
 <div className="flex items-center justify-center min-h-screen bg-base">
 <div className="text-center">
 <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold mx-auto mb-4"></div>
 <p className="text-txt-secondary mb-2">{status}</p>
 {error && (
 <p className="text-red-400 text-sm mt-2">{error}</p>
 )}
 <p className="text-txt-muted text-xs mt-4">Check browser console for details</p>
 </div>
 </div>
 )
}


