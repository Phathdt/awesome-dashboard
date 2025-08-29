# Task Completion Checklist

## Pre-commit/Push Rules

1. **Code Quality**
   - Run `pnpm typecheck` to ensure TypeScript compilation
   - Fix any type errors or warnings
   - Ensure code follows established conventions

2. **Testing** (when implemented)
   - Run all tests before push
   - DO NOT ignore failed tests just to pass the build
   - Ensure tests cover new functionality

3. **Linting** (when configured)
   - Run linting before commit
   - Fix critical issues, be reasonable about style enforcement

4. **Security Check**
   - **NEVER** commit confidential information:
     - .env files with secrets
     - API keys
     - Database credentials
     - Personal tokens

5. **Commit Standards**
   - Use conventional commit format
   - Keep commits focused on actual code changes
   - **NEVER** add AI attribution signatures like:
     - "🤖 Generated with [Claude Code]"
     - "Co-Authored-By: Claude noreply@anthropic.com"
   - Create clean, professional commit messages

## Deployment Checklist

1. Run `pnpm build` to ensure production build works
2. Test the production build locally with `pnpm start`
3. Verify Docker build if using containers
4. Check that all environment variables are properly configured
5. Ensure database migrations are applied (for Supabase integration)

## Development Workflow

1. Create feature branch from main
2. Implement changes with proper TypeScript types
3. Test functionality locally with `pnpm dev`
4. Run type checking with `pnpm typecheck`
5. Commit changes with conventional commit messages
6. Push to remote branch
7. Create pull request for review
