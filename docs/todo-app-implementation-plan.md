# Todo App Implementation Plan

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture Overview](#architecture-overview)
4. [Database Schema Design](#database-schema-design)
5. [Authentication Flow](#authentication-flow)
6. [Component Architecture](#component-architecture)
7. [State Management Strategy](#state-management-strategy)
8. [Security Implementation](#security-implementation)
9. [Phase-by-Phase Implementation Guide](#phase-by-phase-implementation-guide)
10. [File Structure](#file-structure)
11. [Implementation Checklist](#implementation-checklist)

---

## Project Overview

This implementation plan details how to transform the existing React Router v7 application into a comprehensive Todo application with user authentication, real-time updates, and secure data management using Supabase as the backend.

### Key Features

- User authentication with email/password and social login
- CRUD operations for todos (Create, Read, Update, Delete)
- Real-time todo updates across sessions
- User profiles with avatar support
- Protected routes requiring authentication
- Responsive design with TailwindCSS
- TypeScript for type safety
- Server-side rendering support

---

## Technology Stack

### Frontend

- **React Router v7**: Latest routing with SSR support
- **React 19.1.0**: Modern React with latest features
- **TypeScript**: Type safety and developer experience
- **TailwindCSS v4**: Modern styling with utility classes
- **shadcn/ui**: Accessible, customizable UI component library
- **Radix UI**: Unstyled, accessible UI primitives (shadcn/ui foundation)
- **React Query (TanStack Query v5)**: Server state management
- **Supabase JS**: Client library for backend integration
- **Lucide React**: Beautiful & consistent icon library

### Backend (Supabase)

- **Supabase Auth**: User authentication and authorization
- **PostgreSQL**: Relational database with RLS (Row Level Security)
- **Supabase Storage**: File upload for avatars
- **Supabase Realtime**: Real-time todo updates
- **Edge Functions**: Optional serverless functions for complex logic

### Development Tools

- **pnpm**: Package manager
- **Vite**: Build tool and dev server
- **ESLint**: Code linting
- **TypeScript**: Static typing
- **Docker**: Containerization support

---

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Router  │    │  React Query    │    │    Supabase     │
│       v7        │◄──►│   (TanStack)    │◄──►│    Backend      │
│                 │    │                 │    │                 │
│ • SSR Support   │    │ • Caching       │    │ • Auth          │
│ • File Routing  │    │ • Mutations     │    │ • PostgreSQL    │
│ • Middleware    │    │ • Sync          │    │ • Storage       │
│ • Protected     │    │ • Optimistic    │    │ • Realtime      │
│   Routes        │    │   Updates       │    │ • RLS           │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Data Flow

1. **Authentication**: Users authenticate via Supabase Auth
2. **Route Protection**: React Router middleware checks auth status
3. **Data Fetching**: React Query manages server state from Supabase
4. **Real-time Updates**: Supabase Realtime provides live todo updates
5. **Optimistic Updates**: React Query provides immediate UI feedback
6. **Security**: Row Level Security ensures users only access their data

---

## Database Schema Design

### Users Table (Built-in Supabase Auth)

```sql
-- auth.users (managed by Supabase)
-- Contains: id, email, encrypted_password, created_at, updated_at, etc.
```

### Profiles Table

```sql
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  username TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public profiles are viewable by everyone"
ON public.profiles FOR SELECT
USING (true);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);
```

### Todos Table

```sql
CREATE TABLE public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  priority INTEGER DEFAULT 1 CHECK (priority IN (1, 2, 3)), -- 1=Low, 2=Medium, 3=High
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own todos"
ON public.todos FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own todos"
ON public.todos FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own todos"
ON public.todos FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own todos"
ON public.todos FOR DELETE
USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_todos_user_id ON public.todos(user_id);
CREATE INDEX idx_todos_completed ON public.todos(completed);
CREATE INDEX idx_todos_due_date ON public.todos(due_date);
```

### Database Functions

```sql
-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
```

---

## Authentication Flow

### 1. Authentication States

```typescript
type AuthState = {
  user: User | null
  session: Session | null
  loading: boolean
  error: AuthError | null
}
```

### 2. Authentication Flow Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Landing   │───►│    Auth     │───►│  Dashboard  │
│    Page     │    │   (Login)   │    │   (Todos)   │
│             │    │             │    │             │
│ • Marketing │    │ • Email/Pwd │    │ • Todo CRUD │
│ • Features  │    │ • Magic Link│    │ • Profile   │
│ • Sign Up   │    │ • OAuth     │    │ • Settings  │
└─────────────┘    └─────────────┘    └─────────────┘
       ▲                   │                   │
       │                   ▼                   ▼
       └───────────── Sign Out ◄────────────────┘
```

### 3. Authentication Middleware (React Router v7)

```typescript
// app/middleware/auth.server.ts
import { createServerClient } from '@supabase/ssr'

import { redirect } from 'react-router'

export async function authMiddleware({ request, context }) {
  const response = new Response()
  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    cookies: {
      get: (name) => request.headers.get('cookie'),
      set: (name, value, options) => {
        response.headers.append('set-cookie', serialize(name, value, options))
      },
    },
  })

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw redirect('/auth/login')
  }

  context.set('user', session.user)
  context.set('supabase', supabase)
}
```

---

## Component Architecture

### 1. Component Hierarchy

```
App
├── AuthProvider (Context)
├── QueryProvider (React Query)
├── ThemeProvider (shadcn/ui theme)
├── Layout
│   ├── Header (shadcn/ui NavigationMenu)
│   ├── Sidebar (shadcn/ui Sheet/Collapsible)
│   └── Footer
├── Routes
│   ├── Public Routes
│   │   ├── Landing (shadcn/ui Hero components)
│   │   ├── Auth (shadcn/ui Form/Input/Button)
│   │   └── About
│   └── Protected Routes
│       ├── Dashboard
│       │   ├── TodoList (shadcn/ui Card/ScrollArea)
│       │   │   ├── TodoItem (shadcn/ui Card/Checkbox/Badge)
│       │   │   ├── TodoForm (shadcn/ui Form/Input/Textarea)
│       │   │   └── TodoFilters (shadcn/ui Select/DatePicker)
│       │   └── TodoStats (shadcn/ui Chart/Progress)
│       ├── Profile
│       │   ├── ProfileForm (shadcn/ui Form/Input/Textarea)
│       │   └── AvatarUpload (shadcn/ui Avatar/Dialog)
│       └── Settings (shadcn/ui Tabs/Switch/Select)
```

### 2. Key Components

#### AuthProvider Context

```typescript
// app/contexts/AuthContext.tsx
interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (updates: ProfileUpdate) => Promise<void>
}
```

#### TodoItem Component (with shadcn/ui)

```typescript
// app/components/TodoItem.tsx
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Trash2, Edit } from "lucide-react"

interface TodoItemProps {
  todo: Todo;
  onUpdate: (updates: Partial<Todo>) => void;
  onDelete: (id: string) => void;
}

export function TodoItem({ todo, onUpdate, onDelete }: TodoItemProps) {
  return (
    <Card className="mb-2">
      <CardContent className="flex items-center space-x-3 p-4">
        <Checkbox
          checked={todo.completed}
          onCheckedChange={(checked) => onUpdate({ completed: checked })}
        />
        <div className="flex-1">
          <p className={cn("font-medium", todo.completed && "line-through text-muted-foreground")}>
            {todo.title}
          </p>
          {todo.description && (
            <p className="text-sm text-muted-foreground">{todo.description}</p>
          )}
        </div>
        <Badge variant={getPriorityVariant(todo.priority)}>
          {getPriorityLabel(todo.priority)}
        </Badge>
        <div className="flex space-x-1">
          <Button size="sm" variant="ghost" onClick={() => onUpdate(todo)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onDelete(todo.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
```

#### TodoForm Component (with shadcn/ui)

```typescript
// app/components/TodoForm.tsx
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"

interface TodoFormProps {
  onSubmit: (todo: CreateTodoInput) => void;
  initialValues?: Partial<Todo>;
  mode: 'create' | 'edit';
}

export function TodoForm({ onSubmit, initialValues, mode }: TodoFormProps) {
  const form = useForm<TodoFormData>({
    resolver: zodResolver(todoSchema),
    defaultValues: initialValues || {
      title: '',
      description: '',
      priority: 1,
      due_date: undefined
    }
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter todo title..." {...field} />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Enter description..." {...field} />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="priority"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Priority</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="1">Low</SelectItem>
                  <SelectItem value="2">Medium</SelectItem>
                  <SelectItem value="3">High</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full">
          {mode === 'create' ? 'Add Todo' : 'Update Todo'}
        </Button>
      </form>
    </Form>
  )
}
```

---

## State Management Strategy

### 1. Authentication State (React Context)

- User session management
- Authentication state persistence
- Global user data access

### 2. Server State (React Query)

- Todo CRUD operations
- User profile management
- Optimistic updates for better UX
- Real-time synchronization with Supabase

### 3. Client State (useState/useReducer)

- Form states
- UI states (loading, modals, filters)
- Temporary/local data

### 4. React Query Configuration

```typescript
// app/lib/queryClient.ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error?.status === 401) return false
        return failureCount < 3
      },
    },
    mutations: {
      onError: (error) => {
        console.error('Mutation error:', error)
        // Show error toast
      },
    },
  },
})
```

### 5. Custom Hooks for Todos

```typescript
// app/hooks/useTodos.ts
export function useTodos() {
  return useQuery({
    queryKey: ['todos'],
    queryFn: () => supabase.from('todos').select('*').order('created_at', { ascending: false }),
  })
}

export function useCreateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (newTodo: CreateTodoInput) => supabase.from('todos').insert([newTodo]).select().single(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    },
  })
}
```

---

## Security Implementation

### 1. Row Level Security (RLS)

- All tables have RLS enabled by default
- Users can only access their own data
- Policies enforce data isolation

### 2. Authentication Security

- JWT tokens for secure sessions
- Secure cookie handling in SSR
- Auth state validation on route access

### 3. Input Validation

```typescript
// app/lib/validation.ts
export const todoSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  priority: z.number().min(1).max(3),
  due_date: z.date().optional(),
})
```

### 4. Environment Variables

```env
# .env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_service_key # Server only - never expose to client
```

---

## Phase-by-Phase Implementation Guide

### Phase 1: Project Setup & Authentication (Week 1)

#### Dependencies Installation

```bash
# Install Supabase and React Query
pnpm add @supabase/supabase-js @supabase/ssr
pnpm add @tanstack/react-query @tanstack/react-query-devtools
pnpm add zod react-hook-form @hookform/resolvers

# Install shadcn/ui dependencies
pnpm add class-variance-authority clsx tailwind-merge
pnpm add lucide-react @radix-ui/react-slot
pnpm add date-fns # For calendar components

# Initialize shadcn/ui
npx shadcn@latest init

# Install core UI components
npx shadcn@latest add button input form card badge
npx shadcn@latest add checkbox select textarea calendar
npx shadcn@latest add dialog toast tabs avatar progress
```

#### Tasks:

1. **Setup Supabase Project**
   - Create new Supabase project
   - Configure authentication settings
   - Set up environment variables

2. **shadcn/ui Setup**
   - Initialize shadcn/ui with `npx shadcn@latest init`
   - Configure `components.json` for React Router v7
   - Install core UI components (button, input, form, card, etc.)
   - Set up theme provider and CSS variables
   - Create utilities for component styling

3. **Authentication System**
   - Create AuthContext provider
   - Implement login/register forms using shadcn/ui Form components
   - Set up protected route middleware
   - Create auth-related pages with shadcn/ui styling

4. **Basic Layout**
   - Create app layout with shadcn/ui NavigationMenu
   - Implement responsive design with shadcn/ui Sheet for mobile
   - Add loading states using shadcn/ui Skeleton components

#### Files to Create/Modify:

- `components.json` - shadcn/ui configuration file
- `/app/lib/utils.ts` - Utility functions (cn, etc.)
- `/app/lib/supabase.ts` - Supabase client setup
- `/app/lib/supabase.server.ts` - SSR Supabase client
- `/app/contexts/AuthContext.tsx` - Authentication context
- `/app/middleware/auth.server.ts` - Auth middleware
- `/app/routes/_auth.login.tsx` - Login page with shadcn/ui forms
- `/app/routes/_auth.register.tsx` - Register page with shadcn/ui forms
- `/app/routes/_authenticated.dashboard.tsx` - Dashboard layout
- `/app/components/Layout.tsx` - Main layout with shadcn/ui NavigationMenu
- `/app/components/ui/` - Auto-generated shadcn/ui components

### Phase 2: Database Schema & Core Features (Week 2)

#### Tasks:

1. **Database Setup**
   - Create profiles table
   - Create todos table
   - Set up RLS policies
   - Create database functions and triggers

2. **React Query Integration**
   - Configure QueryClient
   - Create custom hooks for data fetching
   - Implement error handling

3. **Basic Todo CRUD with shadcn/ui**
   - Todo list display using shadcn/ui Card and ScrollArea
   - Add new todo with shadcn/ui Form, Input, Textarea
   - Edit existing todos using shadcn/ui Dialog
   - Delete todos with confirmation using shadcn/ui AlertDialog
   - Implement priority badges with shadcn/ui Badge
   - Add completion status with shadcn/ui Checkbox

#### Files to Create/Modify:

- `/app/lib/queryClient.ts` - React Query configuration
- `/app/hooks/useTodos.ts` - Todo-related hooks
- `/app/hooks/useProfile.ts` - Profile-related hooks
- `/app/components/todo/TodoList.tsx` - Todo list with shadcn/ui Card
- `/app/components/todo/TodoItem.tsx` - Individual todo item with shadcn/ui components
- `/app/components/todo/TodoForm.tsx` - Todo creation/edit form with shadcn/ui Form
- `/app/routes/_authenticated.dashboard._index.tsx` - Main dashboard

### Phase 3: Enhanced Features & UX (Week 3)

#### Tasks:

1. **Advanced Todo Features with shadcn/ui**
   - Todo priorities with shadcn/ui Select and Badge
   - Due dates with shadcn/ui Calendar and DatePicker
   - Todo categories/tags with shadcn/ui Select (multi)
   - Search and filtering with shadcn/ui Input and Select components

2. **User Profile Management with shadcn/ui**
   - Profile page with shadcn/ui Tabs layout
   - Avatar upload using shadcn/ui Avatar and Dialog
   - Profile settings with shadcn/ui Form, Switch, Select

3. **Real-time Updates with Enhanced UI**
   - Implement Supabase realtime subscriptions
   - Live todo updates with shadcn/ui Toast notifications
   - Optimistic updates with shadcn/ui loading states

#### Files to Create/Modify:

- `/app/components/todo/TodoFilters.tsx` - Filter and search with shadcn/ui
- `/app/components/todo/TodoStats.tsx` - Statistics with shadcn/ui Chart/Progress
- `/app/routes/_authenticated.profile.tsx` - Profile page with shadcn/ui Tabs
- `/app/components/profile/AvatarUpload.tsx` - Avatar upload with shadcn/ui Dialog
- `/app/hooks/useRealtimeTodos.ts` - Realtime subscriptions
- Additional shadcn/ui components: `npx shadcn@latest add chart popover alert-dialog skeleton`

### Phase 4: Polish & Optimization (Week 4)

#### Tasks:

1. **UI/UX Improvements**
   - Loading states
   - Error boundaries
   - Toast notifications
   - Animations and transitions

2. **Performance Optimization**
   - Code splitting
   - Lazy loading
   - Query optimization

3. **Testing & Documentation**
   - Unit tests for key components
   - Integration tests
   - Update documentation

#### Files to Create/Modify:

- `/app/components/ui/Toast.tsx` - Notification system
- `/app/components/ui/Loading.tsx` - Loading components
- `/app/components/ErrorBoundary.tsx` - Error boundary
- `/app/hooks/useToast.ts` - Toast hook
- Various test files

---

## File Structure

```
app/
├── components/
│   ├── ui/                           # shadcn/ui components (auto-generated)
│   │   ├── button.tsx                # shadcn/ui Button component
│   │   ├── input.tsx                 # shadcn/ui Input component
│   │   ├── form.tsx                  # shadcn/ui Form components
│   │   ├── card.tsx                  # shadcn/ui Card component
│   │   ├── badge.tsx                 # shadcn/ui Badge component
│   │   ├── checkbox.tsx              # shadcn/ui Checkbox component
│   │   ├── select.tsx                # shadcn/ui Select component
│   │   ├── textarea.tsx              # shadcn/ui Textarea component
│   │   ├── calendar.tsx              # shadcn/ui Calendar component
│   │   ├── popover.tsx               # shadcn/ui Popover component
│   │   ├── dialog.tsx                # shadcn/ui Dialog component
│   │   ├── toast.tsx                 # shadcn/ui Toast component
│   │   ├── tabs.tsx                  # shadcn/ui Tabs component
│   │   ├── avatar.tsx                # shadcn/ui Avatar component
│   │   ├── progress.tsx              # shadcn/ui Progress component
│   │   ├── chart.tsx                 # shadcn/ui Chart component
│   │   ├── navigation-menu.tsx       # shadcn/ui Navigation Menu
│   │   ├── sheet.tsx                 # shadcn/ui Sheet (for sidebar)
│   │   ├── scroll-area.tsx           # shadcn/ui Scroll Area
│   │   ├── switch.tsx                # shadcn/ui Switch component
│   │   └── separator.tsx             # shadcn/ui Separator component
│   ├── todo/
│   │   ├── TodoList.tsx              # Uses Card, ScrollArea
│   │   ├── TodoItem.tsx              # Uses Card, Checkbox, Badge
│   │   ├── TodoForm.tsx              # Uses Form, Input, Textarea, Select
│   │   ├── TodoFilters.tsx           # Uses Select, Calendar, Input
│   │   └── TodoStats.tsx             # Uses Chart, Progress
│   ├── auth/
│   │   ├── LoginForm.tsx             # Uses Form, Input, Button
│   │   ├── RegisterForm.tsx          # Uses Form, Input, Button
│   │   └── AuthGuard.tsx
│   ├── profile/
│   │   ├── ProfileForm.tsx           # Uses Form, Input, Textarea
│   │   ├── AvatarUpload.tsx          # Uses Avatar, Dialog, Button
│   │   └── ProfileSettings.tsx       # Uses Tabs, Switch, Select
│   ├── Layout.tsx                    # Uses Navigation Menu, Sheet
│   ├── Header.tsx                    # Uses Navigation Menu
│   ├── Sidebar.tsx                   # Uses Sheet, Collapsible
│   └── ErrorBoundary.tsx
├── contexts/
│   └── AuthContext.tsx
├── hooks/
│   ├── useTodos.ts
│   ├── useProfile.ts
│   ├── useAuth.ts
│   ├── useRealtimeTodos.ts
│   └── useToast.ts
├── lib/
│   ├── supabase.ts
│   ├── supabase.server.ts
│   ├── queryClient.ts
│   ├── validation.ts
│   └── utils.ts
├── middleware/
│   └── auth.server.ts
├── types/
│   ├── auth.ts
│   ├── todo.ts
│   └── profile.ts
├── routes/
│   ├── _index.tsx                    # Landing page
│   ├── _auth.tsx                     # Auth layout
│   ├── _auth.login.tsx               # Login page
│   ├── _auth.register.tsx            # Register page
│   ├── _authenticated.tsx            # Protected layout
│   ├── _authenticated.dashboard._index.tsx  # Dashboard
│   ├── _authenticated.profile.tsx    # Profile page
│   └── _authenticated.settings.tsx   # Settings page
├── styles/
│   └── globals.css
├── app.css
├── root.tsx
├── routes.ts
└── components.json                   # shadcn/ui configuration file
```

### shadcn/ui Configuration (components.json)

```json
{
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "app/app.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "utils": "~/lib/utils",
    "components": "~/components"
  }
}
```

---

## Implementation Checklist

### Phase 1: Setup & Authentication

- [ ] Create Supabase project and configure
- [ ] Install required dependencies (Supabase, React Query, Zod, etc.)
- [ ] **Initialize shadcn/ui** (`npx shadcn@latest init`)
- [ ] **Configure components.json** for React Router v7 setup
- [ ] **Install core shadcn/ui components** (button, input, form, card, badge, etc.)
- [ ] Set up environment variables
- [ ] Create Supabase client configuration
- [ ] **Create app/lib/utils.ts** for shadcn/ui utility functions
- [ ] Implement AuthContext provider
- [ ] Create authentication middleware for protected routes
- [ ] **Build login/register forms** using shadcn/ui Form components
- [ ] Implement session management
- [ ] **Create basic layout** with shadcn/ui NavigationMenu and Sheet
- [ ] Set up protected route system
- [ ] Test authentication flow end-to-end

### Phase 2: Database & Core Features

- [ ] Design and create database schema (profiles, todos)
- [ ] Set up Row Level Security policies
- [ ] Create database functions and triggers
- [ ] Configure React Query client
- [ ] Create todo-related custom hooks
- [ ] **Build TodoList component** using shadcn/ui Card and ScrollArea
- [ ] **Implement TodoItem component** with shadcn/ui Card, Checkbox, Badge
- [ ] **Create TodoForm** using shadcn/ui Form, Input, Textarea, Select
- [ ] **Add todo completion** with shadcn/ui Checkbox components
- [ ] **Implement priority badges** using shadcn/ui Badge component
- [ ] **Add delete confirmation** using shadcn/ui AlertDialog
- [ ] Add error handling and loading states with shadcn/ui components
- [ ] Test CRUD operations with proper data isolation

### Phase 3: Enhanced Features

- [ ] **Add todo priorities** with shadcn/ui Select and Badge components
- [ ] **Add due dates** using shadcn/ui Calendar and DatePicker
- [ ] **Implement search and filtering** with shadcn/ui Input and Select
- [ ] **Install additional components**: `npx shadcn@latest add calendar popover`
- [ ] **Create user profile management** using shadcn/ui Tabs layout
- [ ] **Add avatar upload** with shadcn/ui Avatar and Dialog components
- [ ] Set up real-time subscriptions for live updates
- [ ] **Implement optimistic updates** with shadcn/ui loading states
- [ ] **Add todo statistics** using shadcn/ui Chart and Progress components
- [ ] **Install chart components**: `npx shadcn@latest add chart`
- [ ] **Create responsive design** using shadcn/ui Sheet for mobile navigation
- [ ] Test real-time functionality across multiple sessions

### Phase 4: Polish & Production

- [ ] **Add comprehensive loading states** using shadcn/ui Skeleton components
- [ ] **Implement error boundaries** with custom error pages
- [ ] **Create toast notification system** using shadcn/ui Toast components
- [ ] **Install final components**: `npx shadcn@latest add skeleton toast alert-dialog`
- [ ] **Add smooth animations** leveraging shadcn/ui built-in transitions
- [ ] **Implement theme switching** with shadcn/ui theme provider (dark/light mode)
- [ ] Optimize bundle size and performance
- [ ] Set up proper error logging
- [ ] **Add accessibility features** (ARIA labels, keyboard navigation) - shadcn/ui is accessible by default
- [ ] Write unit tests for critical components
- [ ] Perform security audit
- [ ] Prepare deployment configuration
- [ ] Create production deployment
- [ ] Monitor performance and errors

### Security Checklist

- [ ] Enable RLS on all tables
- [ ] Verify RLS policies prevent data leaks
- [ ] Implement proper input validation
- [ ] Secure environment variable handling
- [ ] Test authentication bypass attempts
- [ ] Verify JWT token handling
- [ ] Check for XSS vulnerabilities
- [ ] Validate file upload security
- [ ] Test with different user roles
- [ ] Audit third-party dependencies

### Performance Checklist

- [ ] Implement query optimization
- [ ] Add proper database indexes
- [ ] Set up caching strategies
- [ ] Optimize image loading and storage
- [ ] Implement code splitting
- [ ] Add service worker for offline support
- [ ] Monitor Core Web Vitals
- [ ] Test on various devices and connections
- [ ] Optimize for mobile performance
- [ ] Set up performance monitoring

---

## Architecture Decision Records (ADRs)

### ADR-001: React Router v7 for Routing

**Status**: Accepted
**Decision**: Use React Router v7 for routing with SSR support
**Rationale**: Provides modern routing with excellent TypeScript support, built-in SSR capabilities, and middleware support for authentication

### ADR-002: React Query for Server State

**Status**: Accepted  
**Decision**: Use TanStack Query v5 for server state management
**Rationale**: Excellent caching, optimistic updates, real-time synchronization, and great developer experience

### ADR-003: Supabase for Backend

**Status**: Accepted
**Decision**: Use Supabase as the complete backend solution
**Rationale**: Provides authentication, database, storage, and real-time features with excellent security (RLS) and developer experience

### ADR-004: Context API for Auth State

**Status**: Accepted
**Decision**: Use React Context API for authentication state management
**Rationale**: Simple, built-in solution that works well with SSR and doesn't require additional dependencies

---

## shadcn/ui Integration Benefits

### Why shadcn/ui for this Todo App?

1. **Accessibility First**: All shadcn/ui components are built on Radix UI primitives, ensuring WCAG compliance out of the box
2. **Consistent Design System**: Pre-designed components that work together seamlessly
3. **Customizable**: Copy-paste approach allows full customization while maintaining consistency
4. **TypeScript Support**: Full TypeScript support with proper type definitions
5. **React Router v7 Compatible**: Works seamlessly with the latest React Router features
6. **Performance**: Tree-shakable components, only bundle what you use
7. **Developer Experience**: Excellent autocomplete, IntelliSense, and documentation

### Key shadcn/ui Components for Todo App

| Component        | Usage                                   | Installation                           |
| ---------------- | --------------------------------------- | -------------------------------------- |
| `Form`           | Login, register, todo creation/editing  | `npx shadcn@latest add form`           |
| `Card`           | Todo items, stat cards, layout sections | `npx shadcn@latest add card`           |
| `Button`         | Actions, navigation, form submission    | `npx shadcn@latest add button`         |
| `Input/Textarea` | Text fields, search, todo descriptions  | `npx shadcn@latest add input textarea` |
| `Select`         | Priority selection, filtering           | `npx shadcn@latest add select`         |
| `Calendar`       | Due date selection                      | `npx shadcn@latest add calendar`       |
| `Dialog`         | Modals, confirmations, todo editing     | `npx shadcn@latest add dialog`         |
| `Toast`          | Notifications, success/error messages   | `npx shadcn@latest add toast`          |
| `Badge`          | Priority indicators, status labels      | `npx shadcn@latest add badge`          |
| `Checkbox`       | Todo completion, bulk actions           | `npx shadcn@latest add checkbox`       |
| `Avatar`         | User profile images                     | `npx shadcn@latest add avatar`         |
| `Progress`       | Loading states, completion metrics      | `npx shadcn@latest add progress`       |
| `Chart`          | Todo statistics and analytics           | `npx shadcn@latest add chart`          |

### Implementation Considerations

1. **Theme Support**: Built-in dark/light mode support with CSS variables
2. **Mobile Responsive**: All components are mobile-first and responsive
3. **Customization**: Use the `cn()` utility function for conditional styling
4. **Icon Integration**: Lucide React icons work seamlessly with shadcn/ui
5. **Animation**: Built-in smooth transitions and animations
6. **Bundle Size**: Only install components you actually use

---

This implementation plan provides a comprehensive roadmap for building a production-ready Todo application with modern React patterns, shadcn/ui components for exceptional user experience, robust security, and accessibility. Each phase builds upon the previous one, ensuring a solid foundation and iterative development approach.
