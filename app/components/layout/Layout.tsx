import { useState, type ReactNode } from 'react'
import { Header } from './Header'
import { Navigation, MobileNavigation } from './Navigation'
import { useAuth } from '~/contexts/AuthContext'
import { cn } from '~/lib/utils'

interface LayoutProps {
  children: ReactNode
  className?: string
}

export function Layout({ children, className }: LayoutProps) {
  const { user, loading, initialized } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Show loading spinner while auth is initializing
  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header onMobileMenuToggle={() => setSidebarOpen(true)} />
      
      <div className="flex">
        {/* Desktop sidebar */}
        {user && (
          <aside className="hidden md:flex w-64 flex-col border-r bg-muted/40 min-h-[calc(100vh-3.5rem)]">
            <div className="flex-1 p-4">
              <Navigation />
            </div>
          </aside>
        )}

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="fixed inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed left-0 top-14 bottom-0 w-64 border-r bg-background shadow-lg">
              <MobileNavigation onClose={() => setSidebarOpen(false)} />
            </div>
          </div>
        )}

        {/* Main content */}
        <main className={cn('flex-1 min-h-[calc(100vh-3.5rem)]', className)}>
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground">Loading...</p>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}

// Specialized layouts for different page types
export function AuthLayout({ children, className }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className={cn('container mx-auto px-4 py-8 flex items-center justify-center min-h-[calc(100vh-3.5rem)]', className)}>
        {children}
      </main>
    </div>
  )
}

export function DashboardLayout({ children, className }: LayoutProps) {
  return (
    <Layout className={cn('p-6', className)}>
      {children}
    </Layout>
  )
}

export function PublicLayout({ children, className }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className={cn('container mx-auto px-4 py-8', className)}>
        {children}
      </main>
    </div>
  )
}