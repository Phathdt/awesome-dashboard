import { type MetaFunction } from 'react-router'
import { Link, useNavigate } from 'react-router'
import { useEffect } from 'react'
import { RegisterForm } from '~/components/auth/RegisterForm'
import { AuthLayout } from '~/components/layout/Layout'
import { useAuth } from '~/contexts/AuthContext'

export const meta: MetaFunction = () => {
  return [
    { title: 'Sign Up | Todo App' },
    { name: 'description', content: 'Create your Todo App account' },
  ]
}

// No server-side loader needed for SPA mode

export default function RegisterPage() {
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

  const handleRegisterSuccess = () => {
    // After successful registration, navigate to login
    navigate('/auth/login')
  }

  const handleSwitchToLogin = () => {
    navigate('/auth/login')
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

  // Don't render register form if user is already authenticated
  if (user) {
    return null
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md space-y-6">
        <RegisterForm 
          onSuccess={handleRegisterSuccess}
          onSwitchToLogin={handleSwitchToLogin}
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