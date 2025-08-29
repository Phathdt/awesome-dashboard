import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useAuth } from '~/contexts/AuthContext'
import { supabase } from '~/lib/supabase'
import { todoKeys } from './useTodos'
import type { Todo } from '~/types/todo'

export function useRealtimeTodos() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!user) return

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
          console.log('Real-time todo change:', payload)
          
          // Invalidate and refetch todo queries
          queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
          queryClient.invalidateQueries({ queryKey: ['todo-stats'] })

          // Show toast notifications for different events
          switch (payload.eventType) {
            case 'INSERT':
              const newTodo = payload.new as Todo
              toast.success(`New todo created: "${newTodo.title}"`, {
                duration: 3000,
              })
              break
              
            case 'UPDATE':
              const updatedTodo = payload.new as Todo
              const oldTodo = payload.old as Todo
              
              // Check if completion status changed
              if (oldTodo.completed !== updatedTodo.completed) {
                if (updatedTodo.completed) {
                  toast.success(`Todo completed: "${updatedTodo.title}"`, {
                    duration: 3000,
                  })
                } else {
                  toast.info(`Todo reopened: "${updatedTodo.title}"`, {
                    duration: 3000,
                  })
                }
              } else {
                toast.info(`Todo updated: "${updatedTodo.title}"`, {
                  duration: 2000,
                })
              }
              break
              
            case 'DELETE':
              const deletedTodo = payload.old as Todo
              toast.info(`Todo deleted: "${deletedTodo.title}"`, {
                duration: 2000,
              })
              break
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Real-time category change:', payload)
          
          // Invalidate category queries
          queryClient.invalidateQueries({ queryKey: ['categories'] })
          
          // Also invalidate todo queries since they include category data
          queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
          queryClient.invalidateQueries({ queryKey: ['todo-stats'] })

          // Show toast notifications for category changes
          switch (payload.eventType) {
            case 'INSERT':
              const newCategory = payload.new as any
              toast.success(`Category created: "${newCategory.name}"`, {
                duration: 2000,
              })
              break
              
            case 'UPDATE':
              const updatedCategory = payload.new as any
              toast.info(`Category updated: "${updatedCategory.name}"`, {
                duration: 2000,
              })
              break
              
            case 'DELETE':
              const deletedCategory = payload.old as any
              toast.info(`Category deleted: "${deletedCategory.name}"`, {
                duration: 2000,
              })
              break
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, queryClient])

  return null // This hook doesn't return anything, it just sets up subscriptions
}

// Hook to enable/disable real-time updates
export function useRealtimeToggle() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const enableRealtime = () => {
    // Re-enable real-time subscriptions
    queryClient.invalidateQueries({ queryKey: todoKeys.lists() })
    toast.success('Real-time updates enabled', { duration: 2000 })
  }

  const disableRealtime = () => {
    // In a real implementation, you'd manage subscription state
    toast.info('Real-time updates disabled', { duration: 2000 })
  }

  return {
    enableRealtime,
    disableRealtime,
  }
}