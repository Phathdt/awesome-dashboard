import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Button } from "~/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { useTodos } from "~/hooks/useTodos";
import { TodoItem } from "./TodoItem";
import { TodoForm } from "./TodoForm";
import { useState } from "react";
import type { Todo } from "~/types/todo";

interface TodoListProps {
  todos?: Todo[];
  isLoading?: boolean;
  error?: Error | null;
  showHeader?: boolean;
  showAddButton?: boolean;
}

export function TodoList({ 
  todos: propTodos, 
  isLoading: propIsLoading, 
  error: propError,
  showHeader = true,
  showAddButton = true
}: TodoListProps) {
  const { data: fetchedTodos, isLoading: fetchedIsLoading, error: fetchedError } = useTodos();
  const [showForm, setShowForm] = useState(false);

  // Use props if provided, otherwise fall back to fetched data
  const todos = propTodos !== undefined ? propTodos : fetchedTodos;
  const isLoading = propIsLoading !== undefined ? propIsLoading : fetchedIsLoading;
  const error = propError !== undefined ? propError : fetchedError;

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-destructive">Failed to load todos. Please try again.</p>
        </CardContent>
      </Card>
    );
  }

  const content = (
    <>
      {showForm && showAddButton && (
        <div className="mb-4 p-4 border rounded-lg">
          <TodoForm onSuccess={() => setShowForm(false)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading todos...
        </div>
      ) : todos && todos.length > 0 ? (
        <div className="space-y-2">
          {todos.map((todo) => (
            <TodoItem key={todo.id} todo={todo} />
          ))}
        </div>
      ) : (
        <div className="text-center p-8">
          <p className="text-muted-foreground mb-4">No todos found.</p>
          {showAddButton && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Todo
            </Button>
          )}
        </div>
      )}
    </>
  );

  if (!showHeader) {
    return <div className="space-y-4">{content}</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-2xl font-bold">My Todos</CardTitle>
          {showAddButton && (
            <Button onClick={() => setShowForm(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Todo
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {content}
        </CardContent>
      </Card>
    </div>
  );
}