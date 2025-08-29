import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import React from 'react'

import { useAuth } from '~/contexts/AuthContext'
import { supabase } from '~/lib/supabase'
import type { CreateTodoInput, Todo, UpdateTodoInput } from '~/types/todo'
import type { TodoFilters } from '~/types/filters'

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

      const { data, error } = await supabase
        .from('todos')
        .select(`
          *,
          categories (
            name,
            color
          )
        `)
        .order('created_at', { ascending: false })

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

// Filtered todos hook with advanced filtering
export function useFilteredTodos(filters: TodoFilters) {
  const { data: allTodos, ...queryResult } = useTodos()

  const filteredTodos = React.useMemo(() => {
    if (!allTodos) return []

    let filtered = allTodos.filter((todo) => {
      // Search filter
      if (filters.search && !todo.title.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }

      // Category filter
      if (filters.category && todo.category_id !== filters.category) {
        return false
      }

      // Priority filter
      if (filters.priority && todo.priority !== filters.priority) {
        return false
      }

      // Completed filter
      if (filters.completed !== null && todo.completed !== filters.completed) {
        return false
      }

      // Overdue filter
      if (filters.overdue) {
        const now = new Date()
        const isOverdue = !todo.completed && todo.due_date && new Date(todo.due_date) < now
        if (!isOverdue) return false
      }

      return true
    })

    // Sort the filtered results
    filtered = filtered.sort((a, b) => {
      const { sortBy, sortOrder } = filters

      let comparison = 0

      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title)
          break
        case 'priority':
          comparison = b.priority - a.priority // Default high to low
          break
        case 'due_date':
          const aDate = a.due_date ? new Date(a.due_date) : new Date(8640000000000000) // Max date for nulls
          const bDate = b.due_date ? new Date(b.due_date) : new Date(8640000000000000)
          comparison = aDate.getTime() - bDate.getTime()
          break
        case 'created_at':
        default:
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          break
      }

      return sortOrder === 'desc' ? -comparison : comparison
    })

    return filtered
  }, [allTodos, filters])

  return {
    ...queryResult,
    data: filteredTodos,
  }
}