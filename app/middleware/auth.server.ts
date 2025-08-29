import { redirect } from 'react-router'
import type { User, Session } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '~/lib/supabase'

export interface AuthLoaderData {
  user: User | null
  session: Session | null
}

/**
 * Server-side authentication check
 * Returns user and session data, or null if not authenticated
 */
export async function getAuthenticatedUser(request: Request): Promise<{
  user: User | null;
  session: Session | null;
  response: Response;
}> {
  const response = new Response()
  
  try {
    const { supabase, response: supabaseResponse } = createSupabaseServerClient(request)
    
    console.log('Getting authenticated user for:', request.url)
    console.log('Request cookies:', request.headers.get('Cookie'))
    
    // Try to get session
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    console.log('Session retrieval result:', { session: !!session, error })

    if (error) {
      console.error('Session retrieval error:', error)
      return { user: null, session: null, response: supabaseResponse }
    }

    if (!session) {
      console.log('No session found in cookies')
      return { user: null, session: null, response: supabaseResponse }
    }

    console.log('Session found, verifying user...')
    // Verify the session is still valid
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error('User verification error:', userError)
      return { user: null, session: null, response: supabaseResponse }
    }

    console.log('User authenticated successfully:', user.email)
    return {
      user: session.user,
      session,
      response: supabaseResponse,
    }
  } catch (error) {
    console.error('Auth middleware error:', error)
    return { user: null, session: null, response }
  }
}

/**
 * Requires authentication - redirects to login if not authenticated
 */
export async function requireAuth(request: Request, redirectTo: string = '/auth/login') {
  console.log('requireAuth called for:', request.url)
  const { user, session, response } = await getAuthenticatedUser(request)
  
  if (!user || !session) {
    console.log('No authenticated user found, redirecting to login')
    const url = new URL(request.url)
    const searchParams = new URLSearchParams({ redirect: url.pathname })
    throw redirect(`${redirectTo}?${searchParams.toString()}`)
  }

  console.log('User authenticated:', user.email)
  return { user, session, response }
}

/**
 * Requires guest (no authentication) - redirects to dashboard if authenticated
 */
export async function requireGuest(request: Request, redirectTo: string = '/dashboard') {
  const { user, session, response } = await getAuthenticatedUser(request)
  
  if (user && session) {
    throw redirect(redirectTo)
  }

  return { user: null, session: null, response }
}

/**
 * Optional authentication - returns user data if available, but doesn't redirect
 */
export async function optionalAuth(request: Request) {
  return await getAuthenticatedUser(request)
}

/**
 * Create response headers for authentication cookies
 */
export function createAuthHeaders(request: Request) {
  const { response } = createSupabaseServerClient(request)
  return response.headers
}