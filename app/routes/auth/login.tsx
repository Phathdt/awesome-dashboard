import { type MetaFunction } from 'react-router'
import { Link, useNavigate } from 'react-router'
import { useEffect } from 'react'
import { LoginForm } from '~/components/auth/LoginForm'
import { AuthLayout } from '~/components/layout/Layout'
import { useAuth } from '~/contexts/AuthContext'

export const meta: MetaFunction = () => {
  return [
    { title: 'Login | Todo App' },
    { name: 'description', content: 'Sign in to your Todo App account' },
  ]
}

// No server-side loader or action needed for SPA mode

export default function LoginPage() {
  const { user, loading, initialized } = useAuth()
  const navigate = useNavigate()

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (initialized && user) {
      const searchParams = new URLSearchParams(window.location.search)
      const redirectTo = searchParams.get('redirect') || '/dashboard'
      navigate(redirectTo, { replace: true })
    }
  }, [user, initialized, navigate])

  const handleSwitchToRegister = () => {
    navigate('/auth/register')
  }

  const handleLoginSuccess = () => {
    const searchParams = new URLSearchParams(window.location.search)
    const redirectTo = searchParams.get('redirect') || '/dashboard'
    navigate(redirectTo, { replace: true })
  }

  // Show loading state until auth is initialized
  if (!initialized) {
    return (
      <AuthLayout>
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-center p-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </div>
      </AuthLayout>
    )
  }

  // Don't render login form if user is already authenticated
  if (user) {
    return null
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md space-y-6">
        <LoginForm 
          onSuccess={handleLoginSuccess}
          onSwitchToRegister={handleSwitchToRegister}
          useServerAction={false}
        />
        
        <div className="text-center">
          <Link 
            to="/" 
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            ← Back to home
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}