# Phase 3: Enhanced Features & UX

## Overview

Phase 3 builds upon the core todo functionality to add advanced features including due dates, categories, search/filtering, user profile management, real-time updates, and analytics dashboard. This phase transforms the basic todo app into a comprehensive productivity tool.

## Prerequisites

- ✅ Phase 2 completed (Database Schema & Core Features)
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
import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(50, "Name too long"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format").default("#6366f1"),
});

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export type CategoryFormData = z.infer<typeof categorySchema>;
```

### File: `app/types/filters.ts`

```typescript
export interface TodoFilters {
  search: string;
  category: string | null;
  priority: number | null;
  completed: boolean | null;
  overdue: boolean;
  sortBy: 'created_at' | 'due_date' | 'priority' | 'title';
  sortOrder: 'asc' | 'desc';
}

export interface TodoStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  byPriority: {
    high: number;
    medium: number;
    low: number;
  };
  byCategory: Array<{
    category: string;
    count: number;
    color: string;
  }>;
  completionRate: number;
  weeklyTrend: Array<{
    date: string;
    completed: number;
    created: number;
  }>;
}
```

## Enhanced React Query Hooks

### File: `app/hooks/useCategories.ts`

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "~/lib/supabase";
import type { Category, CategoryFormData } from "~/types/category";
import { useAuth } from "~/contexts/AuthContext";

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryKeys.all, 'list'] as const,
  list: (filters: string) => [...categoryKeys.lists(), filters] as const,
};

export function useCategories() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: async (): Promise<Category[]> => {
      if (!user) throw new Error("User not authenticated");
      
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (newCategory: CategoryFormData): Promise<Category> => {
      if (!user) throw new Error("User not authenticated");
      
      const { data, error } = await supabase
        .from('categories')
        .insert([{ ...newCategory, user_id: user.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CategoryFormData> }): Promise<Category> => {
      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() });
    },
  });
}
```

### File: `app/hooks/useTodoStats.ts`

```typescript
import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/supabase";
import type { TodoStats } from "~/types/filters";
import { useAuth } from "~/contexts/AuthContext";

export function useTodoStats() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['todo-stats'],
    queryFn: async (): Promise<TodoStats> => {
      if (!user) throw new Error("User not authenticated");
      
      // Fetch all todos with categories
      const { data: todos, error } = await supabase
        .from('todos')
        .select(`
          *,
          categories (
            name,
            color
          )
        `);
      
      if (error) throw error;
      
      const now = new Date();
      const total = todos.length;
      const completed = todos.filter(t => t.completed).length;
      const pending = total - completed;
      const overdue = todos.filter(t => 
        !t.completed && t.due_date && new Date(t.due_date) < now
      ).length;
      
      const byPriority = {
        high: todos.filter(t => t.priority === 3).length,
        medium: todos.filter(t => t.priority === 2).length,
        low: todos.filter(t => t.priority === 1).length,
      };
      
      // Group by category
      const categoryGroups = todos.reduce((acc, todo) => {
        const categoryName = todo.categories?.name || 'Uncategorized';
        const categoryColor = todo.categories?.color || '#6b7280';
        
        if (!acc[categoryName]) {
          acc[categoryName] = { count: 0, color: categoryColor };
        }
        acc[categoryName].count++;
        return acc;
      }, {} as Record<string, { count: number; color: string }>);
      
      const byCategory = Object.entries(categoryGroups).map(([category, data]) => ({
        category,
        count: data.count,
        color: data.color,
      }));
      
      // Calculate weekly trend (last 7 days)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      
      const weeklyTrend = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const dayCompleted = todos.filter(t => 
          t.completed && 
          t.updated_at.split('T')[0] === dateStr
        ).length;
        
        const dayCreated = todos.filter(t => 
          t.created_at.split('T')[0] === dateStr
        ).length;
        
        weeklyTrend.push({
          date: dateStr,
          completed: dayCompleted,
          created: dayCreated,
        });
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
      };
    },
    enabled: !!user,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}
```

## Enhanced Components

### File: `app/components/todo/TodoFilters.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Search, Filter, X } from "lucide-react";
import { useState } from "react";
import type { TodoFilters } from "~/types/filters";
import { useCategories } from "~/hooks/useCategories";
import { PRIORITY_LEVELS } from "~/types/todo";

interface TodoFiltersProps {
  filters: TodoFilters;
  onFiltersChange: (filters: TodoFilters) => void;
  totalCount: number;
  filteredCount: number;
}

export function TodoFilters({ filters, onFiltersChange, totalCount, filteredCount }: TodoFiltersProps) {
  const { data: categories } = useCategories();
  const [isExpanded, setIsExpanded] = useState(false);
  
  const activeFiltersCount = [
    filters.category,
    filters.priority,
    filters.completed,
    filters.overdue,
    filters.search,
  ].filter(Boolean).length;
  
  const resetFilters = () => {
    onFiltersChange({
      search: '',
      category: null,
      priority: null,
      completed: null,
      overdue: false,
      sortBy: 'created_at',
      sortOrder: 'desc',
    });
  };
  
  const handleFilterChange = (key: keyof TodoFilters, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg font-medium">
          Filters
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {activeFiltersCount}
            </Badge>
          )}
        </CardTitle>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <Filter className="h-4 w-4 mr-2" />
            {isExpanded ? 'Hide' : 'Show'} Filters
          </Button>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="h-4 w-4 mr-2" />
              Clear
            </Button>
          )}
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="space-y-2">
            <Label htmlFor="search">Search todos</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="search"
                placeholder="Search by title or description..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Category Filter */}
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={filters.category || ''}
                onValueChange={(value) => handleFilterChange('category', value || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All categories</SelectItem>
                  {categories?.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                        <span>{category.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Priority Filter */}
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={filters.priority?.toString() || ''}
                onValueChange={(value) => handleFilterChange('priority', value ? parseInt(value) : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All priorities</SelectItem>
                  {Object.entries(PRIORITY_LEVELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={filters.completed === null ? '' : filters.completed.toString()}
                onValueChange={(value) => handleFilterChange('completed', value === '' ? null : value === 'true')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="false">Pending</SelectItem>
                  <SelectItem value="true">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Sort Order */}
            <div className="space-y-2">
              <Label>Sort by</Label>
              <Select
                value={`${filters.sortBy}-${filters.sortOrder}`}
                onValueChange={(value) => {
                  const [sortBy, sortOrder] = value.split('-') as [typeof filters.sortBy, typeof filters.sortOrder];
                  onFiltersChange({ ...filters, sortBy, sortOrder });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at-desc">Newest first</SelectItem>
                  <SelectItem value="created_at-asc">Oldest first</SelectItem>
                  <SelectItem value="due_date-asc">Due date (earliest)</SelectItem>
                  <SelectItem value="due_date-desc">Due date (latest)</SelectItem>
                  <SelectItem value="priority-desc">Priority (high to low)</SelectItem>
                  <SelectItem value="priority-asc">Priority (low to high)</SelectItem>
                  <SelectItem value="title-asc">Title (A-Z)</SelectItem>
                  <SelectItem value="title-desc">Title (Z-A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Results summary */}
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
            <span>
              Showing {filteredCount} of {totalCount} todos
            </span>
            {filters.overdue && (
              <Badge variant="destructive" className="text-xs">
                Overdue only
              </Badge>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
```

### File: `app/components/todo/TodoStats.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { Badge } from "~/components/ui/badge";
import { CheckCircle2, Clock, AlertTriangle, TrendingUp } from "lucide-react";
import { useTodoStats } from "~/hooks/useTodoStats";
import { Skeleton } from "~/components/ui/skeleton";

export function TodoStats() {
  const { data: stats, isLoading, error } = useTodoStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-4 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-destructive">Failed to load statistics</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-2xl font-bold">{stats.overdue}</p>
                <p className="text-sm text-muted-foreground">Overdue</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{stats.completionRate}%</p>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Priority Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Priority Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">High Priority</span>
                <Badge variant="destructive">{stats.byPriority.high}</Badge>
              </div>
              <Progress 
                value={stats.total > 0 ? (stats.byPriority.high / stats.total) * 100 : 0} 
                className="h-2" 
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Medium Priority</span>
                <Badge variant="default">{stats.byPriority.medium}</Badge>
              </div>
              <Progress 
                value={stats.total > 0 ? (stats.byPriority.medium / stats.total) * 100 : 0} 
                className="h-2" 
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Low Priority</span>
                <Badge variant="secondary">{stats.byPriority.low}</Badge>
              </div>
              <Progress 
                value={stats.total > 0 ? (stats.byPriority.low / stats.total) * 100 : 0} 
                className="h-2" 
              />
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Category Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.byCategory.length > 0 ? (
              <div className="space-y-3">
                {stats.byCategory.map((category) => (
                  <div key={category.category} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="text-sm">{category.category}</span>
                    </div>
                    <Badge variant="outline">{category.count}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No categories yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Overall Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Overall Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">
                {stats.completed} of {stats.total} todos completed
              </span>
              <span className="text-sm font-medium">{stats.completionRate}%</span>
            </div>
            <Progress value={stats.completionRate} className="h-3" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

### File: `app/components/profile/ProfilePage.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { useAuth } from "~/contexts/AuthContext";
import { useState } from "react";
import { User, Settings, Camera } from "lucide-react";

export function ProfilePage() {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Avatar className="h-20 w-20">
          <AvatarImage src={user?.user_metadata?.avatar_url} />
          <AvatarFallback>
            {user?.email?.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-bold">
            {user?.user_metadata?.full_name || 'User'}
          </h1>
          <p className="text-muted-foreground">{user?.email}</p>
          <Button variant="outline" size="sm" className="mt-2">
            <Camera className="h-4 w-4 mr-2" />
            Change Avatar
          </Button>
        </div>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile" className="flex items-center space-x-2">
            <User className="h-4 w-4" />
            <span>Profile</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Profile Information</CardTitle>
              <Button
                variant="outline"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Cancel' : 'Edit'}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={user?.user_metadata?.full_name || ''}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={user?.email || ''}
                    disabled
                  />
                </div>
              </div>
              
              {isEditing && (
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                  <Button>Save Changes</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Settings panel coming soon...
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

## Real-time Updates

### File: `app/hooks/useRealtimeTodos.ts`

```typescript
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '~/lib/supabase';
import { todoKeys } from './useTodos';
import { useAuth } from '~/contexts/AuthContext';
import { toast } from "sonner";

export function useRealtimeTodos() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('todos-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'todos',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          // Invalidate todos queries to refetch data
          queryClient.invalidateQueries({ queryKey: todoKeys.lists() });
          queryClient.invalidateQueries({ queryKey: ['todo-stats'] });
          
          // Show toast notifications for changes made by other clients
          if (payload.eventType === 'INSERT') {
            toast.success("New todo added");
          } else if (payload.eventType === 'UPDATE') {
            toast.info("Todo updated");
          } else if (payload.eventType === 'DELETE') {
            toast.info("Todo deleted");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);
}
```

## Implementation Steps

### Step 1: Database Extensions (45 minutes)
1. ✅ Create categories table with RLS policies
2. ✅ Add category reference to todos table
3. ✅ Create user preferences table
4. ✅ Test database changes

### Step 2: Enhanced Types & Hooks (60 minutes)
1. ✅ Create category types and validation
2. ✅ Create filter types and stats interfaces
3. ✅ Implement category CRUD hooks
4. ✅ Implement stats hooks

### Step 3: Advanced Components (120 minutes)
1. ✅ Build TodoFilters component
2. ✅ Build TodoStats dashboard
3. ✅ Create profile page with tabs
4. ✅ Test all components

### Step 4: Real-time Features (30 minutes)
1. ✅ Implement real-time todo updates
2. ✅ Add toast notifications
3. ✅ Test multi-client synchronization

### Step 5: Integration (45 minutes)
1. ✅ Update main dashboard to include new components
2. ✅ Add profile route
3. ✅ Test complete workflow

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

## Next Steps

Phase 4 will focus on production polish, optimization, and deployment preparation.