import { Link, useLocation } from 'react-router'
import { CheckSquare, Home, User, Settings, PlusCircle } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { useAuth } from '~/contexts/AuthContext'
import { cn } from '~/lib/utils'

interface NavigationProps {
  className?: string
  onItemClick?: () => void
}

export function Navigation({ className, onItemClick }: NavigationProps) {
  const { user } = useAuth()
  const location = useLocation()

  // Navigation items for authenticated users
  const authenticatedItems = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: Home,
    },
    {
      href: '/todos',
      label: 'My Todos',
      icon: CheckSquare,
    },
    {
      href: '/todos/new',
      label: 'New Todo',
      icon: PlusCircle,
    },
    {
      href: '/profile',
      label: 'Profile',
      icon: User,
    },
    {
      href: '/settings',
      label: 'Settings',
      icon: Settings,
    },
  ]

  // Navigation items for guests
  const guestItems = [
    {
      href: '/',
      label: 'Home',
      icon: Home,
    },
    {
      href: '/auth/login',
      label: 'Login',
      icon: User,
    },
  ]

  const items = user ? authenticatedItems : guestItems

  const isActive = (href: string) => {
    if (href === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(href)
  }

  return (
    <nav className={cn('flex flex-col space-y-1', className)}>
      {items.map((item) => {
        const Icon = item.icon
        const active = isActive(item.href)
        
        return (
          <Link
            key={item.href}
            to={item.href}
            onClick={onItemClick}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

// Mobile sheet navigation
export function MobileNavigation({ onClose }: { onClose?: () => void }) {
  return (
    <div className="flex flex-col space-y-4 p-4">
      <Navigation onItemClick={onClose} />
    </div>
  )
}