import React from 'react'
import { BarChart, TrendingUp, Calendar, CheckCircle, Clock, AlertTriangle } from 'lucide-react'

import { Badge } from '~/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Progress } from '~/components/ui/progress'
import { Separator } from '~/components/ui/separator'
import { useTodoStats } from '~/hooks/useTodoStats'

export function TodoStats() {
  const { data: stats, isLoading, error } = useTodoStats()

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded animate-pulse" />
              <div className="h-4 w-4 bg-muted rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-6 bg-muted rounded animate-pulse mb-2" />
              <div className="h-3 bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error || !stats) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Unable to load statistics.</p>
        </CardContent>
      </Card>
    )
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Todos */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Todos</CardTitle>
            <BarChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.pending} pending, {stats.completed} completed
            </p>
          </CardContent>
        </Card>

        {/* Completion Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completionRate}%</div>
            <Progress value={stats.completionRate} className="mt-2" />
          </CardContent>
        </Card>

        {/* Pending Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">
              Tasks remaining
            </p>
          </CardContent>
        </Card>

        {/* Overdue Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.overdue}</div>
            <p className="text-xs text-muted-foreground">
              Need attention
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Priority Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Priority Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="text-sm">High Priority</span>
                </div>
                <Badge variant="secondary">{stats.byPriority.high}</Badge>
              </div>
              <Progress
                value={stats.total > 0 ? (stats.byPriority.high / stats.total) * 100 : 0}
                className="h-2"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-sm">Medium Priority</span>
                </div>
                <Badge variant="secondary">{stats.byPriority.medium}</Badge>
              </div>
              <Progress
                value={stats.total > 0 ? (stats.byPriority.medium / stats.total) * 100 : 0}
                className="h-2"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-500" />
                  <span className="text-sm">Low Priority</span>
                </div>
                <Badge variant="secondary">{stats.byPriority.low}</Badge>
              </div>
              <Progress
                value={stats.total > 0 ? (stats.byPriority.low / stats.total) * 100 : 0}
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Category Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.byCategory.length > 0 ? (
              <div className="space-y-3">
                {stats.byCategory.map((category, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                        <span className="text-sm">{category.category}</span>
                      </div>
                      <Badge variant="secondary">{category.count}</Badge>
                    </div>
                    <Progress
                      value={stats.total > 0 ? (category.count / stats.total) * 100 : 0}
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No categories yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Activity Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Weekly Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.weeklyTrend.length > 0 ? (
              <div className="grid grid-cols-7 gap-2">
                {stats.weeklyTrend.map((day, index) => {
                  const maxActivity = Math.max(
                    ...stats.weeklyTrend.map((d) => Math.max(d.completed, d.created))
                  )
                  const completedHeight = maxActivity > 0 ? (day.completed / maxActivity) * 100 : 0
                  const createdHeight = maxActivity > 0 ? (day.created / maxActivity) * 100 : 0

                  return (
                    <div key={index} className="flex flex-col items-center space-y-2">
                      <div className="text-xs text-muted-foreground">
                        {formatDate(day.date)}
                      </div>
                      <div className="flex flex-col items-center gap-1 h-24 justify-end">
                        <div
                          className="w-4 bg-green-500 rounded-sm min-h-[2px]"
                          style={{ height: `${completedHeight}%` }}
                          title={`${day.completed} completed`}
                        />
                        <div
                          className="w-4 bg-blue-500 rounded-sm min-h-[2px]"
                          style={{ height: `${createdHeight}%` }}
                          title={`${day.created} created`}
                        />
                      </div>
                      <div className="text-xs space-y-1 text-center">
                        <div className="text-green-600">{day.completed}</div>
                        <div className="text-blue-600">{day.created}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No activity data yet</p>
            )}

            <Separator />

            <div className="flex justify-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-sm" />
                <span className="text-sm text-muted-foreground">Completed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-sm" />
                <span className="text-sm text-muted-foreground">Created</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}