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
      const { data, error } = await supabase.from('todos').select(`
          *,
          categories (
            name,
            color
          )
        `)

      if (error) throw error
      const todos = (data as any[]) || []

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

      const byCategory = Object.entries(categoryGroups).map(([category, categoryData]) => {
        const data = categoryData as { count: number; color: string }
        return {
          category,
          count: data.count,
          color: data.color,
        }
      })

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