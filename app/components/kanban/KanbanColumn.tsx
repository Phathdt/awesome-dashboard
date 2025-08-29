import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { ScrollArea } from '~/components/ui/scroll-area'
import { Badge } from '~/components/ui/badge'
import type { Todo, TodoStatus } from '~/types/todo'
import { KanbanCard } from './KanbanCard'

interface KanbanColumnProps {
  id: TodoStatus
  title: string
  todos: Todo[]
  onEditTodo?: (todo: Todo) => void
  onDeleteTodo?: (id: string) => void
}

export function KanbanColumn({ id, title, todos, onEditTodo, onDeleteTodo }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id })

  const getColumnColor = (status: TodoStatus) => {
    switch (status) {
      case 'todo': return 'border-blue-200 bg-blue-50/50'
      case 'doing': return 'border-yellow-200 bg-yellow-50/50'
      case 'completed': return 'border-green-200 bg-green-50/50'
      default: return 'border-gray-200 bg-gray-50/50'
    }
  }

  const getHeaderColor = (status: TodoStatus) => {
    switch (status) {
      case 'todo': return 'text-blue-700'
      case 'doing': return 'text-yellow-700'
      case 'completed': return 'text-green-700'
      default: return 'text-gray-700'
    }
  }

  const getBadgeVariant = (status: TodoStatus) => {
    switch (status) {
      case 'todo': return 'default'
      case 'doing': return 'secondary'
      case 'completed': return 'outline'
      default: return 'secondary'
    }
  }

  return (
    <div className="flex-shrink-0">
      <Card className={`w-80 ${getColumnColor(id)} ${isOver ? 'ring-2 ring-primary shadow-lg' : ''} transition-all duration-200`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className={`text-lg font-semibold ${getHeaderColor(id)}`}>
              {title}
            </CardTitle>
            <Badge variant={getBadgeVariant(id)} className="font-semibold">
              {todos.length}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <ScrollArea className="h-[600px] pr-4" ref={setNodeRef}>
            <SortableContext items={todos.map(todo => todo.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {todos.map((todo) => (
                  <div key={todo.id} className="group">
                    <KanbanCard 
                      todo={todo} 
                      onEdit={onEditTodo}
                      onDelete={onDeleteTodo}
                    />
                  </div>
                ))}
                {todos.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <div className="text-sm">No tasks in this column</div>
                    <div className="text-xs mt-1 opacity-75">
                      Drag tasks here to organize your workflow
                    </div>
                  </div>
                )}
              </div>
            </SortableContext>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}