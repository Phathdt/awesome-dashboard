# Phase 3: Enhanced Features & UX

## Overview

Phase 3 builds upon the core todo functionality to add advanced features including categories, search/filtering, user profile management, real-time updates, and analytics dashboard. This phase transforms the basic todo app into a comprehensive productivity tool.

## Prerequisites

- ✅ Phase 2 completed (Core Todo System)
- ✅ Basic CRUD operations working
- ✅ User authentication fully functional
- ✅ Core shadcn/ui components installed

## Additional shadcn/ui Components

```bash
# Install additional components for Phase 3
npx shadcn@latest add calendar popover date-picker tabs avatar sheet
npx shadcn@latest add progress chart command separator toast
npx shadcn@latest add navigation-menu collapsible
```

## Database Schema Extensions

### 1. Todo Categories Table

```sql
-- Create categories table
CREATE TABLE public.categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6366f1',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own categories"
ON public.categories FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own categories"
ON public.categories FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own categories"
ON public.categories FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories"
ON public.categories FOR DELETE
USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
```

### 2. Update Todos Table

```sql
-- Add category reference to todos table
ALTER TABLE public.todos
ADD COLUMN category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;

-- Add index for category queries
CREATE INDEX idx_todos_category_id ON public.todos(category_id);
```

### 3. User Preferences Table

```sql
-- Create user preferences table
CREATE TABLE public.user_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  theme TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  default_priority INTEGER DEFAULT 1 CHECK (default_priority IN (1, 2, 3)),
  notifications_enabled BOOLEAN DEFAULT true,
  email_reminders BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own preferences"
ON public.user_preferences FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
ON public.user_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
ON public.user_preferences FOR UPDATE
USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
```

## Enhanced TypeScript Types

### File: `app/types/category.ts`

```typescript
import { z } from 'zod'

export const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(50, 'Name too long'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format')
    .default('#6366f1'),
})

export interface Category {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
  updated_at: string
}

export type CategoryFormData = z.infer<typeof categorySchema>
```

### File: `app/types/filters.ts`

```typescript
export interface TodoFilters {
  search: string
  category: string | null
  priority: number | null
  completed: boolean | null
  overdue: boolean
  sortBy: 'created_at' | 'due_date' | 'priority' | 'title'
  sortOrder: 'asc' | 'desc'
}

export interface TodoStats {
  total: number
  completed: number
  pending: number
  overdue: number
  byPriority: {
    high: number
    medium: number
    low: number
  }
  byCategory: Array<{
    category: string
    count: number
    color: string
  }>
  completionRate: number
  weeklyTrend: Array<{
    date: string
    completed: number
    created: number
  }>
}
```

## Enhanced React Query Hooks

### File: `app/hooks/useCategories.ts`

```typescript
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useAuth } from '~/contexts/AuthContext'
import { supabase } from '~/lib/supabase'
import type { Category, CategoryFormData } from '~/types/category'

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryKeys.all, 'list'] as const,
  list: (filters: string) => [...categoryKeys.lists(), filters] as const,
}

export function useCategories() {
  const { user } = useAuth()

  return useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: async (): Promise<Category[]> => {
      if (!user) throw new Error('User not authenticated')

      const { data, error } = await supabase.from('categories').select('*').order('name', { ascending: true })

      if (error) throw error
      return data || []
    },
    enabled: !!user,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (newCategory: CategoryFormData): Promise<Category> => {
      if (!user) throw new Error('User not authenticated')

      const { data, error } = await supabase
        .from('categories')
        .insert([{ ...newCategory, user_id: user.id }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
    },
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CategoryFormData> }): Promise<Category> => {
      const { data, error } = await supabase.from('categories').update(updates).eq('id', id).select().single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
    },
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('categories').delete().eq('id', id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
    },
  })
}
```

### File: `app/hooks/useTodoStats.ts`

```typescript
import { useQuery } from '@tanstack/react-query'

import { useAuth } from '~/contexts/AuthContext'
import { supabase } from '~/lib/supabase'
import type { TodoStats } from '~/types/filters'

export function useTodoStats() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['todo-stats'],
    queryFn: async (): Promise<TodoStats> => {
      if (!user) throw new Error('User not authenticated')

      // Fetch all todos with categories
      const { data: todos, error } = await supabase.from('todos').select(`
          *,
          categories (
            name,
            color
          )
        `)

      if (error) throw error

      const now = new Date()
      const total = todos.length
      const completed = todos.filter((t) => t.completed).length
      const pending = total - completed
      const overdue = todos.filter((t) => !t.completed && t.due_date && new Date(t.due_date) < now).length

      const byPriority = {
        high: todos.filter((t) => t.priority === 3).length,
        medium: todos.filter((t) => t.priority === 2).length,
        low: todos.filter((t) => t.priority === 1).length,
      }

      // Group by category
      const categoryGroups = todos.reduce(
        (acc, todo) => {
          const categoryName = todo.categories?.name || 'Uncategorized'
          const categoryColor = todo.categories?.color || '#6b7280'

          if (!acc[categoryName]) {
            acc[categoryName] = { count: 0, color: categoryColor }
          }
          acc[categoryName].count++
          return acc
        },
        {} as Record<string, { count: number; color: string }>
      )

      const byCategory = Object.entries(categoryGroups).map(([category, data]) => ({
        category,
        count: data.count,
        color: data.color,
      }))

      // Calculate weekly trend (last 7 days)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)

      const weeklyTrend = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]

        const dayCompleted = todos.filter((t) => t.completed && t.updated_at.split('T')[0] === dateStr).length

        const dayCreated = todos.filter((t) => t.created_at.split('T')[0] === dateStr).length

        weeklyTrend.push({
          date: dateStr,
          completed: dayCompleted,
          created: dayCreated,
        })
      }

      return {
        total,
        completed,
        pending,
        overdue,
        byPriority,
        byCategory,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        weeklyTrend,
      }
    },
    enabled: !!user,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  })
}
```

## Enhanced Components

### File: `app/components/todo/TodoFilters.tsx`

Advanced filtering component with search, category, priority, status, and sorting options.

### File: `app/components/todo/TodoStats.tsx`

Comprehensive statistics dashboard with priority breakdown, category analysis, and progress visualization.

### File: `app/components/profile/ProfilePage.tsx`

User profile management with tabs for profile information and settings.

## Real-time Updates

### File: `app/hooks/useRealtimeTodos.ts`

Real-time todo updates using Supabase subscriptions with toast notifications for multi-client synchronization.

## Implementation Steps

### Step 1: Database Extensions ✅ COMPLETED (45 minutes)

1. ✅ Create categories table with RLS policies
2. ✅ Add category reference to todos table
3. ✅ Create user preferences table
4. ✅ Test database changes

### Step 2: Enhanced Types & Hooks ✅ COMPLETED (60 minutes)

1. ✅ Create category types and validation (`app/types/category.ts`)
2. ✅ Create filter types and stats interfaces (`app/types/filters.ts`)
3. ✅ Implement category CRUD hooks (`app/hooks/useCategories.ts`)
4. ✅ Implement stats hooks (`app/hooks/useTodoStats.ts`)
5. ✅ Implement real-time hooks (`app/hooks/useRealtimeTodos.ts`)

### Step 3: Advanced Components ✅ COMPLETED (120 minutes)

1. ✅ Build TodoFilters component with search, category, priority, status filters
2. ✅ Build TodoStats dashboard with charts and analytics
3. ✅ Create profile page with tabs (profile info and settings)
4. ✅ Build CategoryForm and CategoryList components
5. ✅ Create EnhancedDashboard integrating all features
6. ✅ Test all components with TypeScript compilation

### Step 4: Real-time Features ✅ COMPLETED (30 minutes)

1. ✅ Implement real-time todo updates via Supabase subscriptions
2. ✅ Add toast notifications for all CRUD operations
3. ✅ Test multi-client synchronization across browser tabs

### Step 5: Integration & Enhancement ✅ COMPLETED (45 minutes)

1. ✅ Update TodoForm with category selection (fixed Select component error)
2. ✅ Update TodoItem with category badges and colors
3. ✅ Update TodoList to support filtering
4. ✅ Add profile route with authentication protection
5. ✅ Integrate EnhancedDashboard as main dashboard
6. ✅ Add global Toaster for notifications
7. ✅ Install and configure additional shadcn/ui components
8. ✅ Test complete workflow end-to-end

## Testing Strategy

### Feature Testing

- [ ] Category creation, editing, deletion
- [ ] Todo filtering and searching
- [ ] Statistics accuracy
- [ ] Real-time updates across clients
- [ ] Profile management
- [ ] Responsive design

### Performance Testing

- [ ] Large dataset handling
- [ ] Real-time subscription performance
- [ ] Query optimization verification

## Acceptance Criteria

- [ ] Users can create and manage todo categories
- [ ] Advanced filtering works correctly
- [ ] Statistics display accurate data
- [ ] Real-time updates work seamlessly
- [ ] Profile management is functional
- [ ] All features are responsive and accessible
- [ ] Performance is acceptable with large datasets

## Implementation Status

### ✅ **COMPLETED** - All Phase 3 Features Implemented
- **Database Extensions**: Categories table, todos table updates, user preferences table with RLS policies
- **TypeScript Types**: Complete category.ts and filters.ts with Zod validation
- **React Query Hooks**: 
  - ✅ `useCategories.ts` - Category CRUD operations
  - ✅ `useTodoStats.ts` - Statistics calculations with trends
  - ✅ `useRealtimeTodos.ts` - Real-time subscriptions
  - ✅ Updated `useTodos.ts` - Category support and filtering
- **Enhanced Components**:
  - ✅ `TodoFilters.tsx` - Advanced search and filtering interface
  - ✅ `TodoStats.tsx` - Comprehensive analytics dashboard
  - ✅ `ProfilePage.tsx` - User profile management with tabs
  - ✅ `CategoryForm.tsx` - Category creation/editing with color picker
  - ✅ `CategoryList.tsx` - Category management interface
  - ✅ `EnhancedDashboard.tsx` - Integrated dashboard with all features
- **Updated Existing Components**:
  - ✅ `TodoForm.tsx` - Added category selection (fixed Select component error)
  - ✅ `TodoItem.tsx` - Category badges with colors
  - ✅ `TodoList.tsx` - Flexible filtering support
- **Additional Features**:
  - ✅ Real-time updates with toast notifications
  - ✅ 10+ shadcn/ui components installed and configured
  - ✅ Profile route added with authentication
  - ✅ Enhanced dashboard route with new components
  - ✅ Toaster integration for global notifications
- **Build Status**: ✅ TypeScript compilation successful, production build working

### 🎯 **FEATURES READY FOR USE**
- ✅ Category management (create, edit, delete with colors)
- ✅ Advanced todo filtering (search, category, priority, status, sorting)
- ✅ Rich analytics dashboard (priority breakdowns, category distribution, trends)
- ✅ User profile management (profile info, settings tabs)
- ✅ Real-time collaboration (multi-client synchronization)
- ✅ Toast notifications for all CRUD operations
- ✅ Mobile-responsive design with accessibility features

## Next Steps

Phase 4 will focus on kanban workflow transformation, providing a visual drag-and-drop interface for better task management and workflow organization.