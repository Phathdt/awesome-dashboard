import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

import type { Session, User } from '@supabase/supabase-js'

import { supabase } from '~/lib/supabase'
import type { AuthContextType, AuthState, OAuthProvider, RegisterFormData } from '~/types/auth'
import { getAuthErrorMessage } from '~/types/auth'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true, // Start with loading true for client-side initialization
    initialized: false,
  })

  const authStateRef = useRef(authState)

  useEffect(() => {
    // Always get initial session in client-side mode
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthState((prev) => ({
        ...prev,
        user: session?.user || null,
        session,
        loading: false,
        initialized: true,
      }))
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      const newState = {
        user: session?.user || null,
        session,
        loading: false,
        initialized: true,
      }
      setAuthState(newState)
      authStateRef.current = newState

      // Handle specific auth events
      if (event === 'SIGNED_IN') {
        console.log('User signed in:', session?.user?.email)
      } else if (event === 'SIGNED_OUT') {
        console.log('User signed out')
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed')
      }
    })

    return () => subscription.unsubscribe()
  }, []) // No dependencies needed for client-side initialization

  const signIn = async (email: string, password: string) => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true }))

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        return { error: getAuthErrorMessage(error) }
      }

      // Wait for auth state to be properly set
      if (data.session) {
        console.log('Setting auth state after successful login:', data.session.user.email)
        const newState = {
          ...authStateRef.current,
          user: data.session.user,
          session: data.session,
          initialized: true,
          loading: false,
        }
        setAuthState(newState)
        authStateRef.current = newState
      }

      return {}
    } catch (error) {
      return { error: getAuthErrorMessage(error) }
    } finally {
      setAuthState((prev) => ({ ...prev, loading: false }))
    }
  }

  const signUp = async (data: RegisterFormData) => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true }))

      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.fullName,
          },
        },
      })

      if (error) {
        return { error: getAuthErrorMessage(error) }
      }

      return {}
    } catch (error) {
      return { error: getAuthErrorMessage(error) }
    } finally {
      setAuthState((prev) => ({ ...prev, loading: false }))
    }
  }

  const signOut = async () => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true }))
      await supabase.auth.signOut()
    } catch (error) {
      console.error('Sign out error:', error)
    } finally {
      setAuthState((prev) => ({ ...prev, loading: false }))
    }
  }

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      })

      if (error) {
        return { error: getAuthErrorMessage(error) }
      }

      return {}
    } catch (error) {
      return { error: getAuthErrorMessage(error) }
    }
  }

  const signInWithOAuth = async (provider: OAuthProvider) => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true }))

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      })

      if (error) {
        return { error: getAuthErrorMessage(error) }
      }

      // OAuth redirect will handle the actual authentication
      // The auth state change listener will catch the successful login
      return {}
    } catch (error) {
      return { error: getAuthErrorMessage(error) }
    } finally {
      setAuthState((prev) => ({ ...prev, loading: false }))
    }
  }

  const contextValue: AuthContextType = {
    ...authState,
    signIn,
    signUp,
    signOut,
    resetPassword,
    signInWithOAuth,
  }

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Hook for getting authenticated user (throws if not authenticated)
export function useRequiredAuth() {
  const auth = useAuth()
  if (!auth.user) {
    throw new Error('User must be authenticated to access this resource')
  }
  return auth
}
