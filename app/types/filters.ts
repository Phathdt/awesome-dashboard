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

export const DEFAULT_FILTERS: TodoFilters = {
  search: '',
  category: null,
  priority: null,
  completed: null,
  overdue: false,
  sortBy: 'created_at',
  sortOrder: 'desc',
}

export const SORT_OPTIONS = [
  { value: 'created_at', label: 'Date Created' },
  { value: 'due_date', label: 'Due Date' },
  { value: 'priority', label: 'Priority' },
  { value: 'title', label: 'Title' },
] as const

export const PRIORITY_OPTIONS = [
  { value: 1, label: 'Low', color: 'bg-gray-500' },
  { value: 2, label: 'Medium', color: 'bg-yellow-500' },
  { value: 3, label: 'High', color: 'bg-red-500' },
] as const