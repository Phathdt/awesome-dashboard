import type { Session, User } from '@supabase/supabase-js'

import { z } from 'zod'

// Form validation schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerSchema = z
  .object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Password must be at least 6 characters'),
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

// Form types
export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>

// Authentication state types
export interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  initialized: boolean
}

// OAuth provider types
export type OAuthProvider = 'github' | 'google'

// Authentication context methods
export interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (data: RegisterFormData) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string }>
  signInWithOAuth: (provider: OAuthProvider) => Promise<{ error?: string }>
}

// Profile types
export interface UserProfile {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

// Authentication errors
export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  EMAIL_NOT_CONFIRMED: 'Please check your email and confirm your account',
  USER_NOT_FOUND: 'No account found with this email address',
  SIGNUP_DISABLED: 'Sign up is currently disabled',
  WEAK_PASSWORD: 'Password should be at least 6 characters',
  EMAIL_RATE_LIMIT: 'Too many requests. Please try again later',
  OAUTH_ERROR: 'OAuth authentication failed. Please try again',
  OAUTH_CANCELLED: 'OAuth authentication was cancelled',
  OAUTH_POPUP_BLOCKED: 'Please allow popups for OAuth authentication',
  GENERIC_ERROR: 'An unexpected error occurred. Please try again',
} as const

// Helper function to get user-friendly error messages
export function getAuthErrorMessage(error: any): string {
  if (!error) return AUTH_ERRORS.GENERIC_ERROR

  const message = error.message?.toLowerCase() || ''

  if (message.includes('invalid login credentials')) {
    return AUTH_ERRORS.INVALID_CREDENTIALS
  }

  if (message.includes('email not confirmed')) {
    return AUTH_ERRORS.EMAIL_NOT_CONFIRMED
  }

  if (message.includes('user not found')) {
    return AUTH_ERRORS.USER_NOT_FOUND
  }

  if (message.includes('signup is disabled')) {
    return AUTH_ERRORS.SIGNUP_DISABLED
  }

  if (message.includes('password') && message.includes('weak')) {
    return AUTH_ERRORS.WEAK_PASSWORD
  }

  if (message.includes('rate limit')) {
    return AUTH_ERRORS.EMAIL_RATE_LIMIT
  }

  if (message.includes('oauth') || message.includes('provider')) {
    return AUTH_ERRORS.OAUTH_ERROR
  }

  if (message.includes('cancelled') || message.includes('canceled')) {
    return AUTH_ERRORS.OAUTH_CANCELLED
  }

  if (message.includes('popup') || message.includes('blocked')) {
    return AUTH_ERRORS.OAUTH_POPUP_BLOCKED
  }

  return error.message || AUTH_ERRORS.GENERIC_ERROR
}
