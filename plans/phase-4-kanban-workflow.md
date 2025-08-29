# Phase 4: Kanban Workflow System

## Overview

This phase transforms the existing todo application from an enhanced list-based interface to a modern kanban board system with drag-and-drop functionality. The implementation addresses UI confusion, separates concerns between dashboard overview and todo management, and provides an enhanced user experience with visual workflow management.

## Prerequisites

- ✅ Phase 3 completed (Enhanced Features & UX)
- ✅ Categories and filtering systems working
- ✅ User profiles and statistics implemented
- ✅ Real-time updates functional

## Current Issues Analysis

### Problems Identified
1. **Dashboard Confusion**: Multiple todo management entry points create user confusion
2. **Mixed Responsibilities**: Dashboard serves both as overview and todo management interface
3. **Limited Workflow**: Simple completed/incomplete status doesn't support workflow stages
4. **No Visual Organization**: List-based interface doesn't provide workflow visualization

### Current Architecture
- Dashboard at `/app/routes/dashboard.tsx` contains full TodoList component
- Todo components in `/app/components/todo/` (TodoList, TodoItem, TodoForm)
- Database schema lacks status field (only boolean `completed`)
- Current Todo interface: `id`, `user_id`, `title`, `description`, `completed`, `priority`, `due_date`, `created_at`, `updated_at`

## Requirements & Goals

### 1. Dedicated Todos Page (`/todos`)
- **Route**: New `/todos` page for complete todo management
- **Components**: Move TodoList, TodoForm, and all todo CRUD operations
- **Navigation**: Clean navigation from dashboard to todos page
- **Responsibility**: Single-purpose page focused on todo workflow management

### 2. Kanban Board Features
- **Status System**: Implement "Todo" → "Doing" → "Completed" workflow
- **Drag & Drop**: Seamless card movement between columns
- **Visual Layout**: Column-based kanban board replacing simple list
- **Accessibility**: Full keyboard navigation and screen reader support
- **Performance**: Hardware-accelerated animations and efficient re-rendering

### 3. Updated Dashboard
- **Overview Focus**: Statistics, metrics, and project overview only
- **Single CTA**: One clear "Manage Todos" button linking to `/todos`
- **Quick Insights**: Recent activity, completion rates, due soon items
- **Navigation**: Clear path to dedicated todo management

## Technical Implementation Plan

### Phase 4.1: Database Schema Updates (45 minutes)

#### Database Migration
```sql
-- Add status column to todos table
ALTER TABLE public.todos 
ADD COLUMN status TEXT DEFAULT 'todo' 
CHECK (status IN ('todo', 'doing', 'completed'));

-- Create index for performance
CREATE INDEX idx_todos_status ON public.todos(status);

-- Update existing data (migrate completed todos)
UPDATE public.todos 
SET status = CASE 
  WHEN completed = true THEN 'completed'
  ELSE 'todo'
END;

-- Add updated_at trigger for status changes
CREATE OR REPLACE FUNCTION update_todo_status_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER todo_status_update_trigger
  BEFORE UPDATE ON public.todos
  FOR EACH ROW
  EXECUTE FUNCTION update_todo_status_timestamp();
```

#### TypeScript Type Updates
```typescript
// app/types/todo.ts
export const TODO_STATUS = {
  TODO: 'todo',
  DOING: 'doing', 
  COMPLETED: 'completed'
} as const;

export type TodoStatus = typeof TODO_STATUS[keyof typeof TODO_STATUS];

export const STATUS_LABELS = {
  [TODO_STATUS.TODO]: 'To Do',
  [TODO_STATUS.DOING]: 'In Progress', 
  [TODO_STATUS.COMPLETED]: 'Completed'
} as const;

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  completed: boolean; // Keep for backward compatibility
  status: TodoStatus; // New field
  priority: number;
  due_date?: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateTodoStatusInput {
  id: string;
  status: TodoStatus;
}
```

### Phase 4.2: React Query Hooks Updates (30 minutes)

#### Enhanced Todo Hooks
```typescript
// app/hooks/useTodos.ts
export function useTodosByStatus() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: [...todoKeys.lists(), 'by-status'],
    queryFn: async (): Promise<Record<TodoStatus, Todo[]>> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Group todos by status
      return (data || []).reduce((acc, todo) => {
        const status = todo.status as TodoStatus;
        if (!acc[status]) acc[status] = [];
        acc[status].push(todo);
        return acc;
      }, {} as Record<TodoStatus, Todo[]>);
    },
    enabled: !!user,
  });
}

export function useUpdateTodoStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: UpdateTodoStatusInput): Promise<Todo> => {
      const completed = status === TODO_STATUS.COMPLETED;
      
      const { data, error } = await supabase
        .from('todos')
        .update({ status, completed })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() });
    },
  });
}
```

### Phase 4.3: Routing Updates (15 minutes)

#### Add Todos Route
```typescript
// app/routes.ts
export default [
  // Public routes
  index('routes/index.tsx'),

  // Authentication routes
  route('auth/login', 'routes/auth/login.tsx'),
  route('auth/register', 'routes/auth/register.tsx'),

  // Protected routes
  route('dashboard', 'routes/dashboard.tsx'),
  route('todos', 'routes/todos.tsx'), // New dedicated todos page

  // Keep the original home route for backward compatibility
  route('home', 'routes/home.tsx'),

  // Catch-all 404 route (must be last)
  route('*', 'routes/$.tsx'),
] satisfies RouteConfig
```

### Phase 4.4: Kanban Board Components (4 hours)

#### Install Required Dependencies
```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npx shadcn@latest add card badge button scroll-area separator
```

#### Core Kanban Components

##### KanbanBoard Component
```typescript
// app/components/kanban/KanbanBoard.tsx
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { useState } from 'react';
import { useTodosByStatus, useUpdateTodoStatus } from '~/hooks/useTodos';
import { TODO_STATUS, TodoStatus, Todo } from '~/types/todo';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';

export function KanbanBoard() {
  const { data: todosByStatus, isLoading } = useTodosByStatus();
  const updateTodoStatus = useUpdateTodoStatus();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTodo, setActiveTodo] = useState<Todo | null>(null);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
    
    // Find the active todo
    const todo = Object.values(todosByStatus || {})
      .flat()
      .find(todo => todo.id === event.active.id);
    
    setActiveTodo(todo || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || !active) return;
    
    const todoId = active.id as string;
    const newStatus = over.id as TodoStatus;
    
    // Update todo status if dropped on different column
    if (over.id !== active.data.current?.status) {
      updateTodoStatus.mutate({ id: todoId, status: newStatus });
    }
    
    setActiveId(null);
    setActiveTodo(null);
  };

  const columns = [
    { id: TODO_STATUS.TODO, title: 'To Do' },
    { id: TODO_STATUS.DOING, title: 'In Progress' },
    { id: TODO_STATUS.COMPLETED, title: 'Completed' },
  ];

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>;
  }

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-6 h-full overflow-x-auto p-6">
        <SortableContext items={columns.map(col => col.id)} strategy={horizontalListSortingStrategy}>
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              title={column.title}
              todos={todosByStatus?.[column.id] || []}
            />
          ))}
        </SortableContext>
      </div>
      
      <DragOverlay>
        {activeTodo && <KanbanCard todo={activeTodo} isDragOverlay />}
      </DragOverlay>
    </DndContext>
  );
}
```

##### KanbanColumn Component
```typescript
// app/components/kanban/KanbanColumn.tsx
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { ScrollArea } from '~/components/ui/scroll-area';
import { Badge } from '~/components/ui/badge';
import { Todo, TodoStatus } from '~/types/todo';
import { KanbanCard } from './KanbanCard';

interface KanbanColumnProps {
  id: TodoStatus;
  title: string;
  todos: Todo[];
}

export function KanbanColumn({ id, title, todos }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  const getColumnColor = (status: TodoStatus) => {
    switch (status) {
      case 'todo': return 'border-blue-200 bg-blue-50';
      case 'doing': return 'border-yellow-200 bg-yellow-50';
      case 'completed': return 'border-green-200 bg-green-50';
    }
  };

  return (
    <Card className={`w-80 ${getColumnColor(id)} ${isOver ? 'ring-2 ring-primary' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <Badge variant="secondary">{todos.length}</Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <ScrollArea className="h-[600px] pr-4" ref={setNodeRef}>
          <SortableContext items={todos.map(todo => todo.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {todos.map((todo) => (
                <KanbanCard key={todo.id} todo={todo} />
              ))}
              {todos.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No tasks in this column
                </div>
              )}
            </div>
          </SortableContext>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
```

##### KanbanCard Component
```typescript
// app/components/kanban/KanbanCard.tsx
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Calendar, Edit, Trash2 } from 'lucide-react';
import { Todo, PRIORITY_LEVELS } from '~/types/todo';
import { cn } from '~/lib/utils';

interface KanbanCardProps {
  todo: Todo;
  isDragOverlay?: boolean;
}

export function KanbanCard({ todo, isDragOverlay = false }: KanbanCardProps) {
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
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 3: return 'border-l-red-500';
      case 2: return 'border-l-yellow-500';
      default: return 'border-l-blue-500';
    }
  };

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
        <div className="space-y-2">
          <h3 className="font-medium text-sm leading-tight">{todo.title}</h3>
          
          {todo.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {todo.description}
            </p>
          )}

          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="text-xs">
              {PRIORITY_LEVELS[todo.priority as keyof typeof PRIORITY_LEVELS]}
            </Badge>

            {todo.due_date && (
              <div className="flex items-center text-xs text-muted-foreground">
                <Calendar className="h-3 w-3 mr-1" />
                {new Date(todo.due_date).toLocaleDateString()}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-1 pt-2">
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
              <Edit className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

### Phase 4.5: New Todos Page (1.5 hours)

#### Dedicated Todos Route
```typescript
// app/routes/todos.tsx
import { useEffect } from 'react';
import { useAuth } from '~/contexts/AuthContext';
import { useNavigate, type MetaFunction } from 'react-router';
import { DashboardLayout } from '~/components/layout/Layout';
import { Button } from '~/components/ui/button';
import { Plus } from 'lucide-react';
import { KanbanBoard } from '~/components/kanban/KanbanBoard';
import { TodoForm } from '~/components/todo/TodoForm';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog';

export const meta: MetaFunction = () => {
  return [
    { title: 'Todos | Todo App' }, 
    { name: 'description', content: 'Manage your todos with kanban workflow' }
  ];
};

export default function TodosPage() {
  const { user, loading, initialized } = useAuth();
  const navigate = useNavigate();
  const [showNewTodoDialog, setShowNewTodoDialog] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (initialized && !user) {
      const currentPath = window.location.pathname;
      navigate(`/auth/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
    }
  }, [user, initialized, navigate]);

  // Show loading state until auth is initialized
  if (!initialized || loading) {
    return (
      <DashboardLayout>
        <div className='flex items-center justify-center min-h-[400px]'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent' />
        </div>
      </DashboardLayout>
    );
  }

  // Don't render content if user is not authenticated
  if (!user) {
    return null;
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
                onSuccess={() => setShowNewTodoDialog(false)} 
                onCancel={() => setShowNewTodoDialog(false)} 
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Kanban Board */}
        <KanbanBoard />
      </div>
    </DashboardLayout>
  );
}
```

### Phase 4.6: Dashboard Cleanup (1 hour)

#### Updated Dashboard Component
```typescript
// app/routes/dashboard.tsx (cleaned up version)
import { useEffect } from 'react';
import { DashboardLayout } from '~/components/layout/Layout';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { useAuth } from '~/contexts/AuthContext';
import { Calendar, CheckSquare, ArrowRight, TrendingUp, ListTodo } from 'lucide-react';
import { useNavigate, type MetaFunction, Link } from 'react-router';
import { useTodos } from '~/hooks/useTodos';

export const meta: MetaFunction = () => {
  return [{ title: 'Dashboard | Todo App' }, { name: 'description', content: 'Your personal productivity dashboard' }];
};

export default function DashboardPage() {
  const { user, loading, initialized } = useAuth();
  const navigate = useNavigate();
  const { data: todos } = useTodos();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (initialized && !user) {
      const currentPath = window.location.pathname;
      navigate(`/auth/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
    }
  }, [user, initialized, navigate]);

  // Show loading state until auth is initialized
  if (!initialized || loading) {
    return (
      <DashboardLayout>
        <div className='flex items-center justify-center min-h-[400px]'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent' />
        </div>
      </DashboardLayout>
    );
  }

  // Don't render content if user is not authenticated
  if (!user) {
    return null;
  }

  // Calculate stats from todos data
  const totalTodos = todos?.length || 0;
  const completedTodos = todos?.filter(todo => todo.completed).length || 0;
  const pendingTodos = totalTodos - completedTodos;
  const dueSoon = todos?.filter(todo => {
    if (!todo.due_date || todo.completed) return false;
    const dueDate = new Date(todo.due_date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return dueDate <= tomorrow;
  }).length || 0;

  // Get recent todos (limit to 5 for quick overview)
  const recentTodos = todos?.slice(0, 5) || [];

  return (
    <DashboardLayout>
      <div className='space-y-6'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div>
            <h1 className='text-3xl font-bold tracking-tight'>
              Welcome back, {user.user_metadata?.full_name || 'there'}!
            </h1>
            <p className='text-muted-foreground'>Here's an overview of your productivity and progress.</p>
          </div>
          <Button asChild>
            <Link to="/todos">
              <ListTodo className='mr-2 h-4 w-4' />
              Manage Todos
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Total Todos</CardTitle>
              <CheckSquare className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{totalTodos}</div>
              <p className='text-xs text-muted-foreground'>All your tasks</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Completed</CardTitle>
              <TrendingUp className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{completedTodos}</div>
              <p className='text-xs text-muted-foreground'>
                {totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0}% completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Pending</CardTitle>
              <Calendar className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{pendingTodos}</div>
              <p className='text-xs text-muted-foreground'>{dueSoon} due soon</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Progress</CardTitle>
              <TrendingUp className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0}%
              </div>
              <p className='text-xs text-muted-foreground'>Overall completion</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Overview & Actions */}
        <div className='grid gap-4 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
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
                          className={`text-sm font-medium leading-none ${
                            todo.completed ? 'line-through text-muted-foreground' : ''
                          }`}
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
              <CardDescription>Jump to common tasks</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <Button asChild variant='outline' className='w-full justify-start'>
                <Link to="/todos">
                  <ListTodo className='mr-2 h-4 w-4' />
                  Open Kanban Board
                </Link>
              </Button>
              <Button variant='outline' className='w-full justify-start' disabled>
                <Calendar className='mr-2 h-4 w-4' />
                View Calendar (Coming Soon)
              </Button>
              <Button variant='outline' className='w-full justify-start' disabled>
                <TrendingUp className='mr-2 h-4 w-4' />
                Analytics (Coming Soon)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
```

## Component Architecture Updates

### Install Additional Shadcn Components
```bash
npx shadcn@latest add dialog separator
```

### Update Navigation Layout
```typescript
// app/components/layout/Layout.tsx (add todos link to navigation)
import { Link, useLocation } from 'react-router';
import { ListTodo, Home } from 'lucide-react';

// Add to navigation items
const navigationItems = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Todos', href: '/todos', icon: ListTodo }, // New navigation item
];
```

### Enhanced TodoForm for Status Support
```typescript
// app/components/todo/TodoForm.tsx (add status field)
const todoFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().max(500, 'Description too long').optional(),
  priority: z.number().min(1).max(3),
  status: z.enum(['todo', 'doing', 'completed']).default('todo'), // New field
  due_date: z.string().optional(),
});

// Add status field to form
<div className="space-y-2">
  <Label htmlFor="status">Status</Label>
  <Controller
    name="status"
    control={control}
    render={({ field }) => (
      <Select
        value={field.value}
        onValueChange={field.onChange}
        disabled={isLoading}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select status" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )}
  />
</div>
```

## Testing Strategy

### Unit Testing (2 hours)
```typescript
// __tests__/components/kanban/KanbanBoard.test.tsx
describe('KanbanBoard', () => {
  test('renders all kanban columns', async () => {
    render(<KanbanBoard />);
    
    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  test('allows dragging todo between columns', async () => {
    const mockUpdateStatus = vi.fn();
    
    // Mock drag and drop behavior
    // Test status update on successful drop
    
    expect(mockUpdateStatus).toHaveBeenCalledWith({
      id: 'todo-id',
      status: 'doing'
    });
  });
});

// __tests__/hooks/useTodos.test.tsx
describe('useTodosByStatus', () => {
  test('groups todos by status correctly', async () => {
    const mockTodos = [
      { id: '1', status: 'todo', title: 'Task 1' },
      { id: '2', status: 'doing', title: 'Task 2' },
      { id: '3', status: 'completed', title: 'Task 3' },
    ];

    // Test grouping logic
    const result = await renderHook(() => useTodosByStatus());
    
    expect(result.current.data).toEqual({
      todo: [mockTodos[0]],
      doing: [mockTodos[1]], 
      completed: [mockTodos[2]]
    });
  });
});
```

### Integration Testing (1.5 hours)
- Test database migrations work correctly
- Test authentication flow with new routes
- Test drag and drop functionality end-to-end
- Test responsive design on mobile devices
- Test keyboard accessibility

### Performance Testing (1 hour)
- Measure drag and drop performance with 100+ todos
- Test memory usage during extended drag operations
- Validate smooth animations and transitions
- Test loading states and error boundaries

### Accessibility Testing (1 hour)
- Screen reader compatibility with kanban board
- Keyboard navigation between columns
- Focus management during drag operations
- Color contrast and visual indicators
- ARIA labels and descriptions

## Deployment & Migration Strategy

### Database Migration (30 minutes)
1. **Backup Current Data**: Create full database backup before migration
2. **Run Migration Script**: Execute status column addition and data migration
3. **Verify Data Integrity**: Ensure all existing todos properly migrated
4. **Update Environment**: Deploy new database schema to staging and production

### Feature Rollout (45 minutes)
1. **Feature Flag**: Implement feature toggle for kanban vs. list view
2. **Gradual Rollout**: Enable for small percentage of users initially
3. **Monitor Performance**: Track metrics and user feedback
4. **Full Release**: Complete rollout after validation

### Rollback Plan (15 minutes)
1. **Database Rollback**: Script to remove status column if needed
2. **Code Rollback**: Git tags for quick reversion
3. **User Communication**: Plan for notifying users of any issues

## Success Metrics & KPIs

### User Experience Metrics
- **Task Completion Rate**: Increase in completed todos per week
- **User Engagement**: Time spent in todos page vs. dashboard
- **Feature Adoption**: Percentage of users utilizing drag-and-drop
- **User Satisfaction**: Feedback scores on new kanban interface

### Technical Metrics
- **Performance**: Page load times under 2 seconds
- **Accessibility**: 100% keyboard navigation compliance
- **Mobile Responsiveness**: Successful operation on mobile devices
- **Error Rate**: Less than 1% error rate for drag operations

## Implementation Timeline

### Week 1: Foundation (24 hours)
- **Days 1-2**: Database schema updates and migrations (3 hours)
- **Days 3-4**: TypeScript type updates and React Query hooks (2 hours)  
- **Day 5**: Routing updates and initial component structure (1 hour)
- **Days 6-7**: Core kanban components development (18 hours)

### Week 2: Features & Polish (16 hours)
- **Days 1-2**: Complete kanban board implementation (8 hours)
- **Days 3-4**: New todos page and dashboard cleanup (2.5 hours)
- **Days 5-6**: Component architecture updates and styling (2 hours)
- **Day 7**: Initial testing and bug fixes (3.5 hours)

### Week 3: Testing & Deployment (8.5 hours)
- **Days 1-2**: Comprehensive testing suite (4.5 hours)
- **Days 3-4**: Performance optimization and accessibility (2 hours)
- **Days 5-6**: Deployment preparation and migration scripts (1.25 hours)
- **Day 7**: Production deployment and monitoring (0.75 hour)

**Total Estimated Time: 48.5 hours**

## Acceptance Criteria

- [ ] Users can view todos in kanban board format with three columns
- [ ] Drag-and-drop functionality works smoothly between columns
- [ ] Todo status updates correctly when moved between columns
- [ ] New todos page is accessible and fully functional
- [ ] Dashboard focuses on overview with single CTA to manage todos
- [ ] Navigation includes todos page link
- [ ] All features are mobile-responsive and accessible
- [ ] Performance is acceptable with 100+ todos
- [ ] Database migration preserves all existing data

## Risk Assessment & Mitigation

### High Risk
- **Data Migration Issues**: Mitigation through comprehensive backup and testing
- **Drag Performance**: Mitigation through @dnd-kit's optimized architecture
- **User Adoption**: Mitigation through gradual rollout and user feedback

### Medium Risk  
- **Mobile Experience**: Mitigation through responsive design testing
- **Browser Compatibility**: Mitigation through progressive enhancement
- **Complex State Management**: Mitigation through React Query's proven patterns

### Low Risk
- **Database Schema Changes**: Simple additive changes with fallbacks
- **Component Architecture**: Building on existing proven components
- **Authentication Integration**: No changes to existing auth flow

## Next Steps

Phase 5 will focus on production polish, optimization, and deployment preparation to ensure the application meets enterprise-grade quality standards.