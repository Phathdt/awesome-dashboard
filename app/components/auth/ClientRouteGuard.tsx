import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '~/contexts/AuthContext'

interface ClientRouteGuardProps {
  children: ReactNode
  requireAuth?: boolean
  requireGuest?: boolean
  fallbackComponent?: ReactNode
  redirectTo?: string
}

/**
 * Client-side route guard component for SPA mode
 * Handles authentication requirements and redirects
 */
export function ClientRouteGuard({
  children,
  requireAuth = false,
  requireGuest = false,
  fallbackComponent,
  redirectTo
}: ClientRouteGuardProps) {
  const { user, loading, initialized } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!initialized) return

    if (requireAuth && !user) {
      // User must be authenticated but isn't
      const currentPath = window.location.pathname + window.location.search
      const loginUrl = `/auth/login?redirect=${encodeURIComponent(currentPath)}`
      navigate(redirectTo || loginUrl, { replace: true })
    } else if (requireGuest && user) {
      // User must be guest but is authenticated
      const searchParams = new URLSearchParams(window.location.search)
      const redirect = searchParams.get('redirect') || '/dashboard'
      navigate(redirectTo || redirect, { replace: true })
    }
  }, [user, initialized, requireAuth, requireGuest, navigate, redirectTo])

  // Show loading state until auth is initialized
  if (!initialized || loading) {
    return (
      fallbackComponent || (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      )
    )
  }

  // Handle authentication requirements
  if (requireAuth && !user) {
    return null // Will redirect via useEffect
  }

  if (requireGuest && user) {
    return null // Will redirect via useEffect
  }

  return <>{children}</>
}

/**
 * HOC for protecting routes that require authentication
 */
export function withAuthGuard<T extends {}>(
  Component: React.ComponentType<T>,
  options?: {
    fallbackComponent?: ReactNode
    redirectTo?: string
  }
) {
  return function AuthGuardedComponent(props: T) {
    return (
      <ClientRouteGuard 
        requireAuth 
        fallbackComponent={options?.fallbackComponent}
        redirectTo={options?.redirectTo}
      >
        <Component {...props} />
      </ClientRouteGuard>
    )
  }
}

/**
 * HOC for protecting routes that require guest (unauthenticated) access
 */
export function withGuestGuard<T extends {}>(
  Component: React.ComponentType<T>,
  options?: {
    fallbackComponent?: ReactNode
    redirectTo?: string
  }
) {
  return function GuestGuardedComponent(props: T) {
    return (
      <ClientRouteGuard 
        requireGuest 
        fallbackComponent={options?.fallbackComponent}
        redirectTo={options?.redirectTo}
      >
        <Component {...props} />
      </ClientRouteGuard>
    )
  }
}