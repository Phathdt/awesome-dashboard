import { Card, CardContent } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Trash2, Edit, Calendar } from "lucide-react";
import { cn } from "~/lib/utils";
import type { Todo } from "~/types/todo";
import { PRIORITY_LEVELS } from "~/types/todo";
import { useToggleTodo, useDeleteTodo } from "~/hooks/useTodos";
import { useState } from "react";
import { TodoForm } from "./TodoForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";

interface TodoItemProps {
  todo: Todo;
}

export function TodoItem({ todo }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const toggleTodo = useToggleTodo();
  const deleteTodo = useDeleteTodo();

  const getPriorityVariant = (priority: number) => {
    switch (priority) {
      case 3: return "destructive"; // High
      case 2: return "default"; // Medium
      default: return "secondary"; // Low
    }
  };

  const formatDueDate = (dateString?: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const isOverdue = date < now && !todo.completed;

    return {
      formatted: date.toLocaleDateString(),
      isOverdue
    };
  };

  const dueDate = formatDueDate(todo.due_date);

  if (isEditing) {
    return (
      <Card>
        <CardContent className="p-4">
          <TodoForm
            initialData={todo}
            onSuccess={() => setIsEditing(false)}
            onCancel={() => setIsEditing(false)}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={cn("transition-all", todo.completed && "opacity-60")}>
        <CardContent className="flex items-center space-x-3 p-4">
          <Checkbox
            checked={todo.completed}
            onCheckedChange={() => toggleTodo.mutate(todo)}
            disabled={toggleTodo.isPending}
          />

          <div className="flex-1 space-y-1">
            <p className={cn(
              "font-medium",
              todo.completed && "line-through text-muted-foreground"
            )}>
              {todo.title}
            </p>

            {todo.description && (
              <p className="text-sm text-muted-foreground">
                {todo.description}
              </p>
            )}

            <div className="flex items-center space-x-2">
              <Badge variant={getPriorityVariant(todo.priority)}>
                {PRIORITY_LEVELS[todo.priority as keyof typeof PRIORITY_LEVELS]}
              </Badge>

              {todo.categories && (
                <Badge 
                  variant="outline" 
                  className="border-current text-current"
                  style={{ 
                    borderColor: todo.categories.color, 
                    color: todo.categories.color 
                  }}
                >
                  <div
                    className="w-2 h-2 rounded-full mr-1"
                    style={{ backgroundColor: todo.categories.color }}
                  />
                  {todo.categories.name}
                </Badge>
              )}

              {dueDate && (
                <div className={cn(
                  "flex items-center text-xs",
                  dueDate.isOverdue ? "text-destructive" : "text-muted-foreground"
                )}>
                  <Calendar className="h-3 w-3 mr-1" />
                  {dueDate.formatted}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsEditing(true)}
              disabled={toggleTodo.isPending || deleteTodo.isPending}
            >
              <Edit className="h-4 w-4" />
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowDeleteDialog(true)}
              disabled={toggleTodo.isPending || deleteTodo.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Todo</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{todo.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteTodo.mutate(todo.id);
                setShowDeleteDialog(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}