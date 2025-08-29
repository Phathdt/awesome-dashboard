import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card, CardContent } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Calendar, Edit, Trash2, MoreHorizontal } from 'lucide-react'
import { PRIORITY_LEVELS } from '~/types/todo'
import type { Todo } from '~/types/todo'
import { cn } from '~/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'

interface KanbanCardProps {
  todo: Todo
  isDragOverlay?: boolean
  onEdit?: (todo: Todo) => void
  onDelete?: (id: string) => void
}

export function KanbanCard({ todo, isDragOverlay = false, onEdit, onDelete }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ 
    id: todo.id,
    data: { status: todo.status, todo }
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 3: return 'border-l-red-500'
      case 2: return 'border-l-yellow-500'
      default: return 'border-l-blue-500'
    }
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    onEdit?.(todo)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete?.(todo.id)
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'cursor-grab border-l-4 transition-all hover:shadow-md',
        getPriorityColor(todo.priority),
        isDragging && 'opacity-50',
        isDragOverlay && 'rotate-3 shadow-lg'
      )}
    >
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <h3 className="font-medium text-sm leading-tight flex-1">{todo.title}</h3>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleEdit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          {todo.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {todo.description}
            </p>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {PRIORITY_LEVELS[todo.priority as keyof typeof PRIORITY_LEVELS]}
              </Badge>
              {todo.categories && (
                <Badge 
                  variant="outline" 
                  className="text-xs"
                  style={{ 
                    backgroundColor: `${todo.categories.color}20`,
                    borderColor: todo.categories.color 
                  }}
                >
                  {todo.categories.name}
                </Badge>
              )}
            </div>

            {todo.due_date && (
              <div className="flex items-center text-xs text-muted-foreground">
                <Calendar className="h-3 w-3 mr-1" />
                {new Date(todo.due_date).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}