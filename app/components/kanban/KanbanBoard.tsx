import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { useState } from 'react'
import { useTodosByStatus, useUpdateTodoStatus, useDeleteTodo } from '~/hooks/useTodos'
import { TODO_STATUS, STATUS_LABELS } from '~/types/todo'
import type { TodoStatus, Todo } from '~/types/todo'
import { KanbanColumn } from './KanbanColumn'
import { KanbanCard } from './KanbanCard'
import { useToast } from '~/hooks/use-toast'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog'

interface KanbanBoardProps {
  onEditTodo?: (todo: Todo) => void
}

export function KanbanBoard({ onEditTodo }: KanbanBoardProps) {
  const { data: todosByStatus, isLoading } = useTodosByStatus()
  const updateTodoStatus = useUpdateTodoStatus()
  const deleteTodo = useDeleteTodo()
  const { toast } = useToast()
  
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeTodo, setActiveTodo] = useState<Todo | null>(null)
  const [todoToDelete, setTodoToDelete] = useState<string | null>(null)

  // Configure sensors for better drag behavior
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required to start dragging
      },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
    
    // Find the active todo
    const todo = Object.values(todosByStatus || {})
      .flat()
      .find(todo => todo.id === event.active.id)
    
    setActiveTodo(todo || null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over || !active) {
      setActiveId(null)
      setActiveTodo(null)
      return
    }
    
    const todoId = active.id as string
    const newStatus = over.id as TodoStatus
    
    // Only update if dropped on different column
    if (over.id !== active.data.current?.status) {
      updateTodoStatus.mutate(
        { id: todoId, status: newStatus },
        {
          onSuccess: () => {
            toast({
              title: 'Todo updated',
              description: `Moved to ${STATUS_LABELS[newStatus]}`,
            })
          },
          onError: (error) => {
            toast({
              title: 'Error',
              description: 'Failed to update todo status',
              variant: 'destructive',
            })
            console.error('Error updating todo status:', error)
          }
        }
      )
    }
    
    setActiveId(null)
    setActiveTodo(null)
  }

  const handleDeleteTodo = (id: string) => {
    setTodoToDelete(id)
  }

  const confirmDelete = () => {
    if (!todoToDelete) return
    
    deleteTodo.mutate(todoToDelete, {
      onSuccess: () => {
        toast({
          title: 'Todo deleted',
          description: 'The todo has been permanently deleted.',
        })
      },
      onError: (error) => {
        toast({
          title: 'Error',
          description: 'Failed to delete todo',
          variant: 'destructive',
        })
        console.error('Error deleting todo:', error)
      }
    })
    
    setTodoToDelete(null)
  }

  const columns = [
    { id: TODO_STATUS.TODO, title: STATUS_LABELS[TODO_STATUS.TODO] },
    { id: TODO_STATUS.DOING, title: STATUS_LABELS[TODO_STATUS.DOING] },
    { id: TODO_STATUS.COMPLETED, title: STATUS_LABELS[TODO_STATUS.COMPLETED] },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[400px]">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading your todos...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <DndContext 
        sensors={sensors}
        onDragStart={handleDragStart} 
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-6 h-full overflow-x-auto pb-6">
          <SortableContext items={columns.map(col => col.id)} strategy={horizontalListSortingStrategy}>
            {columns.map((column) => (
              <KanbanColumn
                key={column.id}
                id={column.id}
                title={column.title}
                todos={todosByStatus?.[column.id] || []}
                onEditTodo={onEditTodo}
                onDeleteTodo={handleDeleteTodo}
              />
            ))}
          </SortableContext>
        </div>
        
        <DragOverlay>
          {activeTodo && <KanbanCard todo={activeTodo} isDragOverlay />}
        </DragOverlay>
      </DndContext>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!todoToDelete} onOpenChange={() => setTodoToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the todo
              and remove it from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}