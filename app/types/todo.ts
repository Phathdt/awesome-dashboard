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
  category_id: z.string().optional(),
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
  priority: number
  due_date?: string
  category_id?: string
  created_at: string
  updated_at: string
  // Joined data from categories table
  categories?: {
    name: string
    color: string
  }
}

export interface CreateTodoInput {
  title: string
  description?: string
  priority?: number
  due_date?: Date
  category_id?: string
}

export interface UpdateTodoInput {
  title?: string
  description?: string
  completed?: boolean
  priority?: number
  due_date?: Date
  category_id?: string
}

// Form types can be inferred in components as needed