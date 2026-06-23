import { useAuth } from '@gdnaio/cognito-auth'

/**
 * Hook to get the current authenticated user's ID
 * @returns {string|null} The user ID (sub) or null if not authenticated
 * 
 * NOTE: When AUTH_ENABLED is false, returns a mock user ID for development
 */
export function useUserId() {
  // TEMPORARILY DISABLED: Return mock user ID when auth is disabled
  const AUTH_ENABLED = true
  
  if (!AUTH_ENABLED) {
    // Return a mock user ID so DynamoDB operations still work
    return 'dev-user-123'
  }
  
  const { user, isAuthenticated } = useAuth()
  
  if (!isAuthenticated || !user) {
    return null
  }
  
  // Cognito user ID is typically in user.sub or user.id
  return user.sub || user.id || null
}

export default useUserId

