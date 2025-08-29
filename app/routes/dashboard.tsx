import { useEffect, useState } from 'react'

import { DashboardLayout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { useAuth } from '~/contexts/AuthContext'
import { Calendar, CheckSquare, Plus, TrendingUp } from 'lucide-react'
import { useNavigate, type MetaFunction } from 'react-router'
import { TodoList } from '~/components/todo/TodoList'
import { TodoForm } from '~/components/todo/TodoForm'
import { useTodos } from '~/hooks/useTodos'

export const meta: MetaFunction = () => {
  return [{ title: 'Dashboard | Todo App' }, { name: 'description', content: 'Your personal todo dashboard' }]
}

// No server-side loader needed for SPA mode

export default function DashboardPage() {
  const { user, loading, initialized } = useAuth()
  const navigate = useNavigate()
  const { data: todos } = useTodos()
  const [showQuickForm, setShowQuickForm] = useState(false)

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
        <div className='flex items-center justify-center min-h-[400px]'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent' />
        </div>
      </DashboardLayout>
    )
  }

  // Don't render content if user is not authenticated
  if (!user) {
    return null
  }

  // Calculate real stats from todos data
  const totalTodos = todos?.length || 0
  const completedTodos = todos?.filter(todo => todo.completed).length || 0
  const pendingTodos = totalTodos - completedTodos
  const dueSoon = todos?.filter(todo => {
    if (!todo.due_date || todo.completed) return false
    const dueDate = new Date(todo.due_date)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    return dueDate <= tomorrow
  }).length || 0

  const stats = {
    totalTodos,
    completedTodos,
    pendingTodos,
    dueSoon,
  }

  // Get the most recent todos (limit to 3 for the overview)
  const recentTodos = todos?.slice(0, 3) || []

  return (
    <DashboardLayout>
      <div className='space-y-6'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div>
            <h1 className='text-3xl font-bold tracking-tight'>
              Welcome back, {user.user_metadata?.full_name || 'there'}!
            </h1>
            <p className='text-muted-foreground'>Here's an overview of your todos and productivity.</p>
          </div>
          <Button onClick={() => setShowQuickForm(!showQuickForm)}>
            <Plus className='mr-2 h-4 w-4' />
            New Todo
          </Button>
        </div>

        {/* Quick Todo Form */}
        {showQuickForm && (
          <Card>
            <CardHeader>
              <CardTitle>Create New Todo</CardTitle>
              <CardDescription>Quickly add a new todo to your list</CardDescription>
            </CardHeader>
            <CardContent>
              <TodoForm 
                onSuccess={() => setShowQuickForm(false)} 
                onCancel={() => setShowQuickForm(false)} 
              />
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Total Todos</CardTitle>
              <CheckSquare className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.totalTodos}</div>
              <p className='text-xs text-muted-foreground'>+2 from last week</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Completed</CardTitle>
              <TrendingUp className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.completedTodos}</div>
              <p className='text-xs text-muted-foreground'>
                {stats.totalTodos > 0 ? Math.round((stats.completedTodos / stats.totalTodos) * 100) : 0}% completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Pending</CardTitle>
              <Calendar className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.pendingTodos}</div>
              <p className='text-xs text-muted-foreground'>{stats.dueSoon} due soon</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Progress</CardTitle>
              <TrendingUp className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.totalTodos > 0 ? Math.round((stats.completedTodos / stats.totalTodos) * 100) : 0}%</div>
              <p className='text-xs text-muted-foreground'>Overall completion rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Todos Overview */}
        <div className='grid gap-4 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Recent Todos</CardTitle>
              <CardDescription>Your most recently created todos</CardDescription>
            </CardHeader>
            <CardContent>
              {recentTodos.length > 0 ? (
                <div className='space-y-3'>
                  {recentTodos.map((todo) => (
                    <div key={todo.id} className='flex items-center space-x-3'>
                      <div className={`h-2 w-2 rounded-full ${todo.completed ? 'bg-green-500' : 'bg-yellow-500'}`} />
                      <div className='flex-1 space-y-1'>
                        <p
                          className={`text-sm font-medium leading-none ${todo.completed ? 'line-through text-muted-foreground' : ''}`}
                        >
                          {todo.title}
                        </p>
                        {todo.due_date && (
                          <p className='text-xs text-muted-foreground'>
                            Due: {new Date(todo.due_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>No todos created yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <Button 
                variant='outline' 
                className='w-full justify-start'
                onClick={() => setShowQuickForm(true)}
              >
                <Plus className='mr-2 h-4 w-4' />
                Create New Todo
              </Button>
              <Button 
                variant='outline' 
                className='w-full justify-start'
                onClick={() => {
                  document.getElementById('todo-list-section')?.scrollIntoView({ 
                    behavior: 'smooth' 
                  })
                }}
              >
                <CheckSquare className='mr-2 h-4 w-4' />
                View All Todos
              </Button>
              <Button variant='outline' className='w-full justify-start' disabled>
                <Calendar className='mr-2 h-4 w-4' />
                View Calendar (Coming Soon)
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Full Todo List */}
        <div id="todo-list-section">
          <TodoList />
        </div>
      </div>
    </DashboardLayout>
  )
}
