import React, { useState } from 'react'
import { BarChart3, Filter, Folder, Plus, Settings } from 'lucide-react'

import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Separator } from '~/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { CategoryList } from '~/components/category/CategoryList'
import { TodoFilters } from '~/components/todo/TodoFilters'
import { TodoForm } from '~/components/todo/TodoForm'
import { TodoList } from '~/components/todo/TodoList'
import { TodoStats } from '~/components/todo/TodoStats'
import { useFilteredTodos } from '~/hooks/useTodos'
import { useRealtimeTodos } from '~/hooks/useRealtimeTodos'
import { DEFAULT_FILTERS } from '~/types/filters'
import type { TodoFilters as TodoFiltersType } from '~/types/filters'

export function EnhancedDashboard() {
  // Set up real-time subscriptions
  useRealtimeTodos()

  const [filters, setFilters] = useState<TodoFiltersType>(DEFAULT_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [isCreatingTodo, setIsCreatingTodo] = useState(false)

  const { data: filteredTodos = [], isLoading } = useFilteredTodos(filters)
  
  const hasActiveFilters = React.useMemo(() => {
    return (
      filters.search !== DEFAULT_FILTERS.search ||
      filters.category !== DEFAULT_FILTERS.category ||
      filters.priority !== DEFAULT_FILTERS.priority ||
      filters.completed !== DEFAULT_FILTERS.completed ||
      filters.overdue !== DEFAULT_FILTERS.overdue
    )
  }, [filters])

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Todo Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your tasks with enhanced filtering, categories, and analytics
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={hasActiveFilters ? 'border-primary' : ''}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {hasActiveFilters && <Badge variant="secondary" className="ml-2">Active</Badge>}
          </Button>
          
          <Button onClick={() => setIsCreatingTodo(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Todo
          </Button>
        </div>
      </div>

      <Tabs defaultValue="todos" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        {/* Todos Tab */}
        <TabsContent value="todos" className="space-y-6">
          {/* Create Todo Form */}
          {isCreatingTodo && (
            <Card>
              <CardHeader>
                <CardTitle>Create New Todo</CardTitle>
                <CardDescription>Add a new task to your todo list</CardDescription>
              </CardHeader>
              <CardContent>
                <TodoForm
                  onSuccess={() => setIsCreatingTodo(false)}
                  onCancel={() => setIsCreatingTodo(false)}
                />
              </CardContent>
            </Card>
          )}

          {/* Filters */}
          {showFilters && (
            <TodoFilters
              filters={filters}
              onFiltersChange={setFilters}
              totalCount={filteredTodos.length} // This would be all todos in a real app
              filteredCount={filteredTodos.length}
            />
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Showing</p>
                    <p className="text-2xl font-bold">{filteredTodos.length}</p>
                  </div>
                  <div className="text-muted-foreground">
                    <BarChart3 className="h-8 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-2xl font-bold">
                      {filteredTodos.filter(t => t.completed).length}
                    </p>
                  </div>
                  <div className="text-green-600">
                    <BarChart3 className="h-8 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold">
                      {filteredTodos.filter(t => !t.completed).length}
                    </p>
                  </div>
                  <div className="text-orange-600">
                    <BarChart3 className="h-8 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Todo List */}
          <div>
            {isLoading ? (
              <Card>
                <CardContent className="p-6">
                  <div className="animate-pulse space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center space-x-4">
                        <div className="w-4 h-4 bg-muted rounded" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-3/4" />
                          <div className="h-3 bg-muted rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <TodoList todos={filteredTodos} />
            )}
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="mb-4">
            <h2 className="text-2xl font-bold">Analytics & Insights</h2>
            <p className="text-muted-foreground">
              Track your productivity and todo completion patterns
            </p>
          </div>
          <TodoStats />
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-6">
          <div className="mb-4">
            <h2 className="text-2xl font-bold">Category Management</h2>
            <p className="text-muted-foreground">
              Create and manage categories to organize your todos
            </p>
          </div>
          <CategoryList />
        </TabsContent>
      </Tabs>
    </div>
  )
}