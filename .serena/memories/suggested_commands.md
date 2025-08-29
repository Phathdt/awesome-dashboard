# Suggested Commands

## Development Commands

### Primary Development

- `pnpm dev` - Start development server with HMR at http://localhost:5173
- `pnpm build` - Create production build
- `pnpm start` - Start production server from build files
- `pnpm typecheck` - Run React Router typegen and TypeScript checking

### Package Management (pnpm)

- `pnpm install` - Install dependencies
- `pnpm add <package>` - Add dependency
- `pnpm add -D <package>` - Add dev dependency
- `pnpm remove <package>` - Remove dependency
- `pnpm update` - Update dependencies

### Git Commands

- `git status` - Check repository status
- `git add .` - Stage all changes
- `git commit -m "message"` - Commit changes
- `git push` - Push to remote
- `git pull` - Pull from remote

### Docker Commands

- `docker build -t awesome-dashboard .` - Build Docker image
- `docker run -p 3000:3000 awesome-dashboard` - Run container

### System Commands (Linux)

- `ls` - List directory contents
- `cd <directory>` - Change directory
- `pwd` - Print working directory
- `find . -name "*.ts" -o -name "*.tsx"` - Find TypeScript files
- `grep -r "pattern" .` - Search for patterns in files
- `cat <file>` - Display file contents
- `tail -f <logfile>` - Follow log files

### Database Commands (Future)

- `psql` - PostgreSQL client for Supabase database queries
