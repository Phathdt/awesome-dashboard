# Code Style and Conventions

## TypeScript Configuration

- Strict TypeScript enabled
- ES2022 target and module system
- JSX set to react-jsx
- Verbose module syntax enabled
- Skip lib check for faster builds

## File Structure Conventions

- `app/` - Main application code
- `app/routes/` - Route components
- `app/+types/` - Generated TypeScript types
- Path alias: `~/*` maps to `./app/*`

## Naming Conventions

- Files: kebab-case for routes (e.g., `home.tsx`)
- Components: PascalCase
- Variables and functions: camelCase
- Constants: UPPER_SNAKE_CASE

## Code Quality Guidelines

- Don't be too harsh on code linting
- Prioritize functionality and readability over strict style enforcement
- Use reasonable code quality standards that enhance developer productivity
- Use try-catch error handling
- Write self-documenting code
- Add meaningful comments for complex logic

## React Router v7 Patterns

- Use file-based routing in `app/routes/`
- Export route components as default
- Use `Route.LinksFunction` for route-specific links
- Use `Route.ErrorBoundaryProps` for error boundaries
- Leverage SSR capabilities (currently enabled)

## Component Patterns

- Functional components with hooks
- TypeScript interfaces for props
- Error boundaries for robust error handling
- Layout components for consistent structure
