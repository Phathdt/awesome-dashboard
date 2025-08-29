import { type MetaFunction } from 'react-router'
import { useNavigate } from 'react-router'
import { useEffect } from 'react'
import { CheckSquare, Plus, Calendar, TrendingUp } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { DashboardLayout } from '~/components/layout/Layout'
import { useAuth } from '~/contexts/AuthContext'

export const meta: MetaFunction = () => {
  return [
    { title: 'Dashboard | Todo App' },
    { name: 'description', content: 'Your personal todo dashboard' },
  ]
}

// No server-side loader needed for SPA mode

export default function DashboardPage() {
  const { user, loading, initialized } = useAuth()
  const navigate = useNavigate()

  // Redirect to login if not authenticated
  useEffect(() => {
    if (initialized && !user) {
      const currentPath = window.location.pathname
      navigate(`/auth/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true })
    }
  }, [user, initialized, navigate])

  // Show loading state until auth is initialized
  if (!initialized || loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    )
  }

  // Don't render content if user is not authenticated
  if (!user) {
    return null
  }

  // Mock data - will be replaced with real data from Supabase in Phase 2
  const stats = {
    totalTodos: 12,
    completedTodos: 7,
    pendingTodos: 5,
    dueSoon: 2,
  }

  const recentTodos = [
    { id: 1, title: 'Complete project proposal', completed: false, dueDate: '2025-08-30' },
    { id: 2, title: 'Review team feedback', completed: true, dueDate: '2025-08-29' },
    { id: 3, title: 'Prepare presentation', completed: false, dueDate: '2025-08-31' },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back, {user.user_metadata?.full_name || 'there'}!
            </h1>
            <p className="text-muted-foreground">
              Here's an overview of your todos and productivity.
            </p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Todo
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Todos</CardTitle>
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTodos}</div>
              <p className="text-xs text-muted-foreground">
                +2 from last week
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedTodos}</div>
              <p className="text-xs text-muted-foreground">
                {Math.round((stats.completedTodos / stats.totalTodos) * 100)}% completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingTodos}</div>
              <p className="text-xs text-muted-foreground">
                {stats.dueSoon} due soon
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Progress</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round((stats.completedTodos / stats.totalTodos) * 100)}%
              </div>
              <p className="text-xs text-muted-foreground">
                +5% from yesterday
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Todos */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Todos</CardTitle>
              <CardDescription>
                Your most recently created todos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentTodos.map((todo) => (
                  <div key={todo.id} className="flex items-center space-x-3">
                    <div className={`h-2 w-2 rounded-full ${todo.completed ? 'bg-green-500' : 'bg-yellow-500'}`} />
                    <div className="flex-1 space-y-1">
                      <p className={`text-sm font-medium leading-none ${todo.completed ? 'line-through text-muted-foreground' : ''}`}>
                        {todo.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Due: {new Date(todo.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start">
                <Plus className="mr-2 h-4 w-4" />
                Create New Todo
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <CheckSquare className="mr-2 h-4 w-4" />
                View All Todos
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Calendar className="mr-2 h-4 w-4" />
                View Calendar
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}