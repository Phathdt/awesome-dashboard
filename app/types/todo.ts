import { z } from 'zod'

// Todo status levels
export const TODO_STATUS = {
  TODO: 'todo',
  DOING: 'doing',
  COMPLETED: 'completed',
} as const

export type TodoStatus = typeof TODO_STATUS[keyof typeof TODO_STATUS]

export const STATUS_LABELS = {
  [TODO_STATUS.TODO]: 'To Do',
  [TODO_STATUS.DOING]: 'In Progress',
  [TODO_STATUS.COMPLETED]: 'Completed',
} as const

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
  completed: boolean // Keep for backward compatibility
  status: TodoStatus // New field for kanban workflow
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
  status?: TodoStatus
  due_date?: Date
  category_id?: string
}

export interface UpdateTodoInput {
  title?: string
  description?: string
  completed?: boolean
  status?: TodoStatus
  priority?: number
  due_date?: Date
  category_id?: string
}

export interface UpdateTodoStatusInput {
  id: string
  status: TodoStatus
}

// Form types can be inferred in components as needed