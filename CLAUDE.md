# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React Router v7 application with TypeScript and TailwindCSS, built using modern full-stack patterns. The project uses pnpm as the package manager and is configured for server-side rendering by default.

### Tech Stack

- **Framework**: React Router v7 (full-stack React framework)
- **Language**: TypeScript with strict configuration
- **Styling**: TailwindCSS v4 with Vite plugin
- **Package Manager**: pnpm
- **Build Tool**: Vite with React Router dev tools
- **Deployment**: Docker support with multi-stage builds

## Development Commands

### Core Commands

```bash
# Development server with HMR
pnpm dev

# Production build
pnpm build

# Type checking and code generation
pnpm typecheck

# Start production server
pnpm start
```

### Docker Commands

```bash
# Build Docker image
docker build -t awesome-dashboard .

# Run containerized app
docker run -p 3000:3000 awesome-dashboard
```

## Architecture & Structure

### File Structure

```
app/
├── routes/          # Route components
├── routes.ts        # Route configuration
├── root.tsx         # Root layout component
├── app.css          # Global styles
└── welcome/         # Welcome page components
```

### Key Architectural Patterns

**Route Configuration**: Uses file-based routing with explicit route configuration in `app/routes.ts`. Routes are defined using the `RouteConfig` type and exported as an array.

**Server-Side Rendering**: Configured for SSR by default in `react-router.config.ts`. Can be disabled by setting `ssr: false` for SPA mode.

**TypeScript Path Mapping**: Uses `~/*` alias pointing to `./app/*` for clean imports within the app directory.

**Styling Architecture**: TailwindCSS v4 integrated via Vite plugin for optimal performance and tree-shaking.

### Component Structure

- `root.tsx` exports: `App`, `ErrorBoundary`, `Layout` functions, and `links` constant
- Routes are organized in `app/routes/` with TypeScript files
- Welcome components are modularized in `app/welcome/`

## Build & Deployment

### Build Output

The build process generates:

```
build/
├── client/    # Static assets for browser
└── server/    # Server-side code
```

### Docker Strategy

Uses multi-stage builds for optimization:

1. Development dependencies installation
2. Production dependencies installation
3. Application build
4. Final runtime image

### Deployment Targets

- Docker containers (AWS ECS, Google Cloud Run, Azure Container Apps)
- Node.js hosting platforms (Railway, Fly.io, Digital Ocean)
- Static hosting with server functions

## Development Notes

### TypeScript Configuration

- Strict mode enabled with comprehensive type checking
- Module resolution set to "bundler" for Vite compatibility
- React JSX transform configured
- Path aliases configured for clean imports

### Vite Configuration

Key plugins enabled:

- `@tailwindcss/vite` for TailwindCSS processing
- `@react-router/dev/vite` for React Router dev tools
- `vite-tsconfig-paths` for TypeScript path resolution

### Server Configuration

- Uses `@react-router/serve` for production server
- Configured for port 3000 in Docker setup
- Server-side rendering enabled by default
