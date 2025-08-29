import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  // Public routes
  index("routes/index.tsx"),
  
  // Authentication routes
  route("auth/login", "routes/auth/login.tsx"),
  route("auth/register", "routes/auth/register.tsx"),
  
  // Protected routes
  route("dashboard", "routes/dashboard.tsx"),
  
  // Keep the original home route for backward compatibility
  route("home", "routes/home.tsx"),
] satisfies RouteConfig;
