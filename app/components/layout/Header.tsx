import { Link } from 'react-router'
import { LogOut, User, Menu, CheckSquare } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { useAuth } from '~/contexts/AuthContext'
import { cn } from '~/lib/utils'

interface HeaderProps {
  onMobileMenuToggle?: () => void
  className?: string
}

export function Header({ onMobileMenuToggle, className }: HeaderProps) {
  const { user, signOut, loading } = useAuth()

  return (
    <header className={cn('border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60', className)}>
      <div className="container flex h-14 items-center justify-between px-4">
        {/* Left section - Logo and mobile menu */}
        <div className="flex items-center gap-4">
          {onMobileMenuToggle && (
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={onMobileMenuToggle}
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          )}
          
          <Link to="/" className="flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block">
              Todo App
            </span>
          </Link>
        </div>

        {/* Navigation - Desktop */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="text-foreground/60 transition-colors hover:text-foreground/80"
              >
                Dashboard
              </Link>
              <Link
                to="/todos"
                className="text-foreground/60 transition-colors hover:text-foreground/80"
              >
                Todos
              </Link>
              <Link
                to="/profile"
                className="text-foreground/60 transition-colors hover:text-foreground/80"
              >
                Profile
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth/login"
                className="text-foreground/60 transition-colors hover:text-foreground/80"
              >
                Login
              </Link>
              <Link
                to="/auth/register"
                className="text-foreground/60 transition-colors hover:text-foreground/80"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>

        {/* Right section - User menu */}
        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end text-sm">
                <span className="font-medium truncate max-w-[120px]">
                  {user.user_metadata?.full_name || user.email}
                </span>
                <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                  {user.email}
                </span>
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                className="relative h-8 w-8 rounded-full"
              >
                <User className="h-4 w-4" />
                <span className="sr-only">User menu</span>
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => signOut()}
                disabled={loading}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline-block ml-2">Sign out</span>
                <span className="sr-only sm:hidden">Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 md:hidden">
              <Link to="/auth/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/auth/register">
                <Button size="sm">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}