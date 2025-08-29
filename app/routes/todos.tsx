import { useEffect, useState } from 'react'
import { useAuth } from '~/contexts/AuthContext'
import { useNavigate, type MetaFunction } from 'react-router'
import { DashboardLayout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/button'
import { Plus } from 'lucide-react'
import { KanbanBoard } from '~/components/kanban/KanbanBoard'
import { TodoForm } from '~/components/todo/TodoForm'
import type { Todo } from '~/types/todo'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog'

export const meta: MetaFunction = () => {
  return [
    { title: 'Todos | Todo App' }, 
    { name: 'description', content: 'Manage your todos with kanban workflow' }
  ]
}

export default function TodosPage() {
  const { user, loading, initialized } = useAuth()
  const navigate = useNavigate()
  const [showNewTodoDialog, setShowNewTodoDialog] = useState(false)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)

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

  const handleEditTodo = (todo: Todo) => {
    setEditingTodo(todo)
  }

  const handleCloseDialogs = () => {
    setShowNewTodoDialog(false)
    setEditingTodo(null)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Todos</h1>
            <p className="text-muted-foreground">
              Manage your tasks with drag-and-drop kanban workflow
            </p>
          </div>
          
          <Dialog open={showNewTodoDialog} onOpenChange={setShowNewTodoDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Todo
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Todo</DialogTitle>
              </DialogHeader>
              <TodoForm 
                onSuccess={handleCloseDialogs} 
                onCancel={handleCloseDialogs} 
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Kanban Board */}
        <div className="min-h-[700px]">
          <KanbanBoard onEditTodo={handleEditTodo} />
        </div>
      </div>

      {/* Edit Todo Dialog */}
      <Dialog open={!!editingTodo} onOpenChange={(open) => !open && setEditingTodo(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Todo</DialogTitle>
          </DialogHeader>
          {editingTodo && (
            <TodoForm 
              initialData={editingTodo}
              onSuccess={handleCloseDialogs} 
              onCancel={handleCloseDialogs} 
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}