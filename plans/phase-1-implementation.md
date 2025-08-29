# Phase 1 Implementation Plan: Authentication & UI Foundation

## Overview
This plan implements the foundational components for a React Router v7 + Supabase + shadcn/ui Todo application, focusing on authentication and UI setup.

## Current Project State
- React Router v7 project already scaffolded
- TypeScript and TailwindCSS v4 configured
- Basic app structure in place (`app/root.tsx`, `app/routes.ts`)

## Implementation Steps

### Step 1: Install Essential Dependencies
```bash
# Core dependencies
pnpm add @supabase/supabase-js @supabase/ssr
pnpm add @tanstack/react-query @tanstack/react-query-devtools
pnpm add zod react-hook-form @hookform/resolvers

# shadcn/ui dependencies
pnpm add class-variance-authority clsx tailwind-merge
pnpm add lucide-react @radix-ui/react-slot date-fns
```

### Step 2: Initialize shadcn/ui
```bash
npx shadcn@latest init
```
- Configure `components.json` for React Router v7 compatibility
- Set up proper paths and component structure

### Step 3: Install Core shadcn/ui Components
```bash
npx shadcn@latest add button input form card badge
npx shadcn@latest add checkbox select textarea
```

### Step 4: File Structure Creation
```
app/
├── lib/
│   ├── utils.ts                    # shadcn/ui utilities
│   ├── supabase.ts                 # Supabase client config
│   └── queryClient.ts              # React Query client
├── contexts/
│   └── AuthContext.tsx             # Authentication context
├── middleware/
│   └── auth.server.ts              # Authentication middleware
├── components/
│   ├── ui/                         # shadcn/ui components
│   ├── layout/
│   │   ├── Header.tsx              # Main header
│   │   ├── Navigation.tsx          # Navigation menu
│   │   └── Layout.tsx              # Main layout wrapper
│   └── auth/
│       ├── LoginForm.tsx           # Login form
│       └── RegisterForm.tsx        # Register form
├── routes/
│   ├── auth/
│   │   ├── login.tsx               # Login page
│   │   └── register.tsx            # Register page
│   ├── dashboard.tsx               # Protected dashboard
│   └── index.tsx                   # Public home page
└── types/
    └── auth.ts                     # Authentication types
```

### Step 5: Environment Setup
- Create `.env` file with Supabase configuration
- Set up Supabase project and authentication

### Step 6: Core Implementation Tasks

#### 6.1 Utility Functions (`app/lib/utils.ts`)
- Set up `cn()` function for class merging
- Export utility functions for shadcn/ui

#### 6.2 Supabase Configuration (`app/lib/supabase.ts`)
- Create client-side Supabase client
- Set up server-side Supabase client for SSR
- Configure authentication methods

#### 6.3 React Query Setup (`app/lib/queryClient.ts`)
- Configure QueryClient with proper defaults
- Set up error handling and retry logic

#### 6.4 Authentication Context (`app/contexts/AuthContext.tsx`)
- Create AuthProvider with user state management
- Implement login/logout/register methods
- Handle authentication state persistence

#### 6.5 Authentication Middleware (`app/middleware/auth.server.ts`)
- Server-side authentication checks
- Route protection logic
- Session management

#### 6.6 Authentication Forms
- **LoginForm** (`app/components/auth/LoginForm.tsx`)
  - Email/password form with validation
  - Integration with shadcn/ui Form components
  - Error handling and loading states
  
- **RegisterForm** (`app/components/auth/RegisterForm.tsx`)
  - User registration with email confirmation
  - Form validation with Zod schemas
  - Success/error feedback

#### 6.7 Layout Components
- **Header** (`app/components/layout/Header.tsx`)
  - Navigation with user menu
  - Authentication state display
  - Mobile responsive design

- **Navigation** (`app/components/layout/Navigation.tsx`)
  - Primary navigation menu
  - Protected route links
  - User profile dropdown

- **Layout** (`app/components/layout/Layout.tsx`)
  - Main layout wrapper
  - Sidebar/content structure
  - Mobile menu integration

#### 6.8 Route Implementation
- **Login Route** (`app/routes/auth/login.tsx`)
  - Login page with form
  - Redirect logic for authenticated users
  - Loading and error states

- **Register Route** (`app/routes/auth/register.tsx`)
  - Registration page
  - Email confirmation flow
  - Redirect after successful registration

- **Dashboard Route** (`app/routes/dashboard.tsx`)
  - Protected dashboard page
  - Authentication checks
  - Basic layout structure

- **Home Route** (`app/routes/index.tsx`)
  - Public landing page
  - Navigation to auth pages
  - Marketing content

### Step 7: Testing & Validation
- Test authentication flow end-to-end
- Verify route protection works correctly
- Test mobile responsive design
- Validate form submissions and error handling

## Key Technical Requirements

### TypeScript Configuration
- Strict type checking enabled
- Proper type definitions for Supabase
- Form validation with Zod schemas

### React Router v7 Integration
- SSR-compatible authentication
- Proper route protection
- Server-side session handling

### shadcn/ui Integration
- Consistent component usage
- Proper theming setup
- Accessibility compliance

### Supabase Integration
- Row Level Security (RLS) setup
- Authentication providers configuration
- Real-time capabilities preparation

## Success Criteria
- [ ] Users can register new accounts
- [ ] Users can log in with email/password
- [ ] Authentication state persists across page refreshes
- [ ] Protected routes redirect unauthenticated users
- [ ] UI is responsive and accessible
- [ ] All forms have proper validation and error handling
- [ ] Loading states are implemented throughout
- [ ] TypeScript compilation passes without errors

## Next Steps (Phase 2 Preparation)
- Database schema design for todos
- React Query hooks for todo operations
- Basic CRUD component structure