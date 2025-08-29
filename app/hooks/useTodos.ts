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