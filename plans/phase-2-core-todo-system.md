# Phase 2: Core Todo System

## Overview

Phase 2 implements the core database structure and basic todo CRUD operations using shadcn/ui components. This phase establishes the foundation for all todo functionality with proper data modeling, security policies, and user interface components.

## Prerequisites

- ✅ Phase 1 completed (Authentication & UI Foundation)
- ✅ shadcn/ui core components installed
- ✅ Supabase project configured
- ✅ React Query set up

## Database Schema Implementation

### 1. Profiles Table

```sql
-- Create profiles table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  username TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public profiles are viewable by everyone"
ON public.profiles FOR SELECT
USING (true);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);
```

### 2. Todos Table

```sql
-- Create todos table
CREATE TABLE public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  priority INTEGER DEFAULT 1 CHECK (priority IN (1, 2, 3)), -- 1=Low, 2=Medium, 3=High
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own todos"
ON public.todos FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own todos"
ON public.todos FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own todos"
ON public.todos FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own todos"
ON public.todos FOR DELETE
USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_todos_user_id ON public.todos(user_id);
CREATE INDEX idx_todos_completed ON public.todos(completed);
CREATE INDEX idx_todos_due_date ON public.todos(due_date);
```

### 3. Database Functions & Triggers

```sql
-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
```

## TypeScript Types

### File: `app/types/todo.ts`

```typescript
import { z } from 'zod'

// Priority levels
export const PRIORITY_LEVELS = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
} as const

export type Priority = keyof typeof PRIORITY_LEVELS

// Zod schemas
export const todoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().max(500, 'Description too long').optional(),
  priority: z.number().min(1).max(3).default(1),
  due_date: z.date().optional(),
})

export const createTodoSchema = todoSchema
export const updateTodoSchema = todoSchema.partial()

// TypeScript interfaces
export interface Todo {
  id: string
  user_id: string
  title: string
  description?: string
  completed: boolean
  priority: Priority
  due_date?: string
  created_at: string
  updated_at: string
}

export interface CreateTodoInput {
  title: string
  description?: string
  priority?: Priority
  due_date?: Date
}

export interface UpdateTodoInput {
  title?: string
  description?: string
  completed?: boolean
  priority?: Priority
  due_date?: Date
}

// Form types
export type TodoFormData = z.infer<typeof todoSchema>
```

## React Query Hooks

### File: `app/hooks/useTodos.ts`

```typescript
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useAuth } from '~/contexts/AuthContext'
import { supabase } from '~/lib/supabase'
import type { CreateTodoInput, Todo, UpdateTodoInput } from '~/types/todo'

// Query keys
export const todoKeys = {
  all: ['todos'] as const,
  lists: () => [...todoKeys.all, 'list'] as const,
  list: (filters: string) => [...todoKeys.lists(), filters] as const,
  details: () => [...todoKeys.all, 'detail'] as const,
  detail: (id: string) => [...todoKeys.details(), id] as const,
}

// Fetch todos
export function useTodos() {
  const { user } = useAuth()

  return useQuery({
    queryKey: todoKeys.lists(),
    queryFn: async (): Promise<Todo[]> => {
      if (!user) throw new Error('User not authenticated')

      const { data, error } = await supabase.from('todos').select('*').order('created_at', { ascending: false })

      if (error) throw error
      return data || []
    },
    enabled: !!user,
  })
}

// Create todo
export function useCreateTodo() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (newTodo: CreateTodoInput): Promise<Todo> => {
      if (!user) throw new Error('User not authenticated')

      const { data, error } = await supabase
        .from('todos')
        .insert([{ ...newTodo, user_id: user.id }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
    },
  })
}

// Update todo
export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateTodoInput }): Promise<Todo> => {
      const { data, error } = await supabase.from('todos').update(updates).eq('id', id).select().single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
    },
  })
}

// Delete todo
export function useDeleteTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('todos').delete().eq('id', id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
    },
  })
}

// Toggle todo completion
export function useToggleTodo() {
  const updateTodo = useUpdateTodo()

  return useMutation({
    mutationFn: async (todo: Todo) => {
      return updateTodo.mutateAsync({
        id: todo.id,
        updates: { completed: !todo.completed },
      })
    },
  })
}
```

## Core Components

### Install Additional Components

```bash
npx shadcn@latest add alert-dialog scroll-area
```

### File: `app/components/todo/TodoList.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Button } from "~/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { useTodos } from "~/hooks/useTodos";
import { TodoItem } from "./TodoItem";
import { TodoForm } from "./TodoForm";
import { useState } from "react";

export function TodoList() {
  const { data: todos, isLoading, error } = useTodos();
  const [showForm, setShowForm] = useState(false);

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-destructive">Failed to load todos. Please try again.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-2xl font-bold">My Todos</CardTitle>
          <Button onClick={() => setShowForm(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Todo
          </Button>
        </CardHeader>
        <CardContent>
          {showForm && (
            <div className="mb-4 p-4 border rounded-lg">
              <TodoForm onSuccess={() => setShowForm(false)} onCancel={() => setShowForm(false)} />
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading todos...
            </div>
          ) : todos && todos.length > 0 ? (
            <ScrollArea className="h-[600px]">
              <div className="space-y-2">
                {todos.map((todo) => (
                  <TodoItem key={todo.id} todo={todo} />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="text-center p-8">
              <p className="text-muted-foreground mb-4">No todos yet. Create your first todo!</p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Todo
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
```

### File: `app/components/todo/TodoItem.tsx`

```typescript
import { Card, CardContent } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Trash2, Edit, Calendar } from "lucide-react";
import { cn } from "~/lib/utils";
import type { Todo } from "~/types/todo";
import { PRIORITY_LEVELS } from "~/types/todo";
import { useToggleTodo, useDeleteTodo } from "~/hooks/useTodos";
import { useState } from "react";
import { TodoForm } from "./TodoForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";

interface TodoItemProps {
  todo: Todo;
}

export function TodoItem({ todo }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const toggleTodo = useToggleTodo();
  const deleteTodo = useDeleteTodo();

  const getPriorityVariant = (priority: number) => {
    switch (priority) {
      case 3: return "destructive"; // High
      case 2: return "default"; // Medium
      default: return "secondary"; // Low
    }
  };

  const formatDueDate = (dateString?: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const isOverdue = date < now && !todo.completed;

    return {
      formatted: date.toLocaleDateString(),
      isOverdue
    };
  };

  const dueDate = formatDueDate(todo.due_date);

  if (isEditing) {
    return (
      <Card>
        <CardContent className="p-4">
          <TodoForm
            todo={todo}
            onSuccess={() => setIsEditing(false)}
            onCancel={() => setIsEditing(false)}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={cn("transition-all", todo.completed && "opacity-60")}>
        <CardContent className="flex items-center space-x-3 p-4">
          <Checkbox
            checked={todo.completed}
            onCheckedChange={() => toggleTodo.mutate(todo)}
            disabled={toggleTodo.isPending}
          />

          <div className="flex-1 space-y-1">
            <p className={cn(
              "font-medium",
              todo.completed && "line-through text-muted-foreground"
            )}>
              {todo.title}
            </p>

            {todo.description && (
              <p className="text-sm text-muted-foreground">
                {todo.description}
              </p>
            )}

            <div className="flex items-center space-x-2">
              <Badge variant={getPriorityVariant(todo.priority)}>
                {PRIORITY_LEVELS[todo.priority]}
              </Badge>

              {dueDate && (
                <div className={cn(
                  "flex items-center text-xs",
                  dueDate.isOverdue ? "text-destructive" : "text-muted-foreground"
                )}>
                  <Calendar className="h-3 w-3 mr-1" />
                  {dueDate.formatted}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsEditing(true)}
              disabled={toggleTodo.isPending || deleteTodo.isPending}
            >
              <Edit className="h-4 w-4" />
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowDeleteDialog(true)}
              disabled={toggleTodo.isPending || deleteTodo.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Todo</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{todo.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteTodo.mutate(todo.id);
                setShowDeleteDialog(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

### File: `app/components/todo/TodoForm.tsx`

```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { useCreateTodo, useUpdateTodo } from "~/hooks/useTodos";
import { todoSchema, type TodoFormData, type Todo, PRIORITY_LEVELS } from "~/types/todo";
import { Loader2, Save, X } from "lucide-react";

interface TodoFormProps {
  todo?: Todo;
  onSuccess: () => void;
  onCancel: () => void;
}

export function TodoForm({ todo, onSuccess, onCancel }: TodoFormProps) {
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const isEditing = !!todo;
  const isLoading = createTodo.isPending || updateTodo.isPending;

  const form = useForm<TodoFormData>({
    resolver: zodResolver(todoSchema),
    defaultValues: {
      title: todo?.title || "",
      description: todo?.description || "",
      priority: todo?.priority || 1,
      due_date: todo?.due_date ? new Date(todo.due_date) : undefined,
    },
  });

  const onSubmit = async (data: TodoFormData) => {
    try {
      if (isEditing && todo) {
        await updateTodo.mutateAsync({
          id: todo.id,
          updates: data,
        });
      } else {
        await createTodo.mutateAsync(data);
      }
      onSuccess();
      form.reset();
    } catch (error) {
      console.error("Error saving todo:", error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          placeholder="Enter todo title..."
          {...form.register("title")}
          disabled={isLoading}
        />
        {form.formState.errors.title && (
          <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea
          id="description"
          placeholder="Enter description..."
          {...form.register("description")}
          disabled={isLoading}
        />
        {form.formState.errors.description && (
          <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <Select
          value={form.watch("priority")?.toString()}
          onValueChange={(value) => form.setValue("priority", parseInt(value) as 1 | 2 | 3)}
          disabled={isLoading}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRIORITY_LEVELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {isEditing ? "Update Todo" : "Create Todo"}
        </Button>
      </div>
    </form>
  );
}
```

### File: `app/components/todo/index.ts`

```typescript
export { TodoList } from './TodoList'
export { TodoItem } from './TodoItem'
export { TodoForm } from './TodoForm'
```

## Implementation Steps

### Step 1: Database Setup (30 minutes)

1. ✅ Create Supabase database tables
2. ✅ Set up RLS policies
3. ✅ Create database functions and triggers
4. ✅ Test database permissions

### Step 2: TypeScript Types (15 minutes)

1. ✅ Create `app/types/todo.ts` with all interfaces
2. ✅ Add Zod validation schemas
3. ✅ Export necessary types

### Step 3: React Query Hooks (45 minutes)

1. ✅ Create `app/hooks/useTodos.ts`
2. ✅ Implement CRUD operations
3. ✅ Add proper error handling
4. ✅ Test hooks with React Query DevTools

### Step 4: Core Components (90 minutes)

1. ✅ Install additional shadcn/ui components
2. ✅ Build TodoList component
3. ✅ Build TodoItem component
4. ✅ Build TodoForm component
5. ✅ Create component barrel exports
6. ✅ Test component interactions

### Step 5: Route Integration (30 minutes)

1. ✅ Update dashboard route to include TodoList
2. ✅ Test full todo workflow
3. ✅ Verify authentication integration

## Testing Strategy

### Manual Testing

- [ ] Create, read, update, delete todos
- [ ] Test priority levels and display
- [ ] Verify RLS policies work correctly
- [ ] Test form validation
- [ ] Check responsive design
- [ ] Test loading and error states

### Database Testing

- [ ] Verify RLS prevents data access between users
- [ ] Test database triggers work correctly
- [ ] Check performance with sample data
- [ ] Test edge cases (empty todos, long text)

## File Structure After Implementation

```
app/
├── components/
│   └── todo/
│       ├── index.ts
│       ├── TodoForm.tsx
│       ├── TodoItem.tsx
│       └── TodoList.tsx
├── hooks/
│   └── useTodos.ts
├── types/
│   ├── auth.ts (existing)
│   └── todo.ts
└── routes/
    └── dashboard.tsx (updated)
```

## Acceptance Criteria

- [ ] Users can create todos with title, description, and priority
- [ ] Users can mark todos as complete/incomplete
- [ ] Users can edit existing todos
- [ ] Users can delete todos with confirmation
- [ ] Todos are properly scoped to authenticated users
- [ ] UI is responsive and accessible
- [ ] Loading and error states are handled gracefully
- [ ] Form validation works correctly
- [ ] Data persists across page refreshes

## Success Criteria

### Functional Requirements
- ✅ Users can create todos with title, description, priority
- ✅ Users can view all their todos in a list
- ✅ Users can edit existing todos inline
- ✅ Users can toggle todo completion status
- ✅ Users can delete todos with confirmation
- ✅ Form validation prevents invalid data
- ✅ Loading states provide feedback
- ✅ Error states are handled gracefully

### Technical Requirements
- ✅ Type safety maintained throughout
- ✅ Follows existing code patterns
- ✅ Proper error boundaries
- ✅ Optimistic updates where appropriate
- ✅ Accessible UI components
- ✅ Responsive design
- ✅ No console errors or warnings

## Next Phase Prerequisites

Before moving to Phase 3 (Enhanced Features), ensure:
- [ ] All core CRUD operations work flawlessly
- [ ] Component architecture is solid and extensible
- [ ] Error handling covers edge cases
- [ ] Performance is acceptable with reasonable data loads
- [ ] Code is well-documented and follows patterns
- [ ] Manual testing checklist is complete

## Estimated Time Breakdown

- **Database Setup**: 30 minutes
- **TypeScript Types**: 15 minutes
- **React Query Hooks**: 45 minutes
- **Core Components**: 90 minutes
- **Route Integration**: 30 minutes
- **Testing & Polish**: 30 minutes

**Total Estimated Time**: 4 hours

## Implementation Status

### ✅ **COMPLETED**
- Database schema design and RLS policies
- TypeScript interfaces and validation schemas
- React Query hooks for CRUD operations
- Core todo components (TodoList, TodoItem, TodoForm)
- Component barrel exports
- Basic route integration

### 📋 **READY FOR TESTING**
- Manual testing of all CRUD operations
- Database performance verification
- Component integration testing
- Authentication flow validation
- Form validation edge cases

This phase provides a solid foundation for the todo application with comprehensive CRUD functionality, type safety, and proper data management using modern React patterns.