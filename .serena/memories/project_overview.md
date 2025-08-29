# Project Overview

## Project Purpose

This is a React Router v7 application called "awesome-dashboard" that serves as a modern, production-ready template for building full-stack React applications. The project is currently in its initial state and will be transformed into a comprehensive Todo App with user authentication and Supabase integration.

## Tech Stack

- **Framework**: React Router v7 with SSR enabled
- **Frontend**: React 19.1.0 with TypeScript
- **Styling**: TailwindCSS v4
- **Package Manager**: pnpm
- **Build Tool**: Vite 6.3.3
- **Deployment**: Docker support included
- **Backend (planned)**: Supabase for authentication and database
- **State Management (planned)**: React Query (TanStack Query)

## Key Features

- Server-side rendering (SSR) enabled
- Hot Module Replacement (HMR)
- Asset bundling and optimization
- TypeScript by default
- TailwindCSS for styling
- Docker containerization support

## Current Project Structure

```
/
├── app/
│   ├── routes/
│   │   └── home.tsx
│   ├── welcome/
│   │   ├── logo-dark.svg
│   │   ├── logo-light.svg
│   │   └── welcome.tsx
│   ├── app.css
│   ├── root.tsx
│   └── routes.ts
├── public/
├── build/ (generated)
├── package.json
├── tsconfig.json
├── react-router.config.ts
├── vite.config.ts
├── Dockerfile
└── README.md
```

## Development Environment

- Platform: Linux
- Node.js with ES2022 modules
- Strict TypeScript configuration
- Path alias: `~/*` -> `./app/*`
