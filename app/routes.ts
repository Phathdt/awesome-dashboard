import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  // Public routes
  index('routes/index.tsx'),

  // Authentication routes
  route('auth/login', 'routes/auth/login.tsx'),
  route('auth/register', 'routes/auth/register.tsx'),

  // Protected routes
  route('dashboard', 'routes/dashboard.tsx'),
  route('todos', 'routes/todos.tsx'),
  route('profile', 'routes/profile.tsx'),

  // Keep the original home route for backward compatibility
  route('home', 'routes/home.tsx'),

  // Catch-all 404 route (must be last)
  route('*', 'routes/$.tsx'),
] satisfies RouteConfig
