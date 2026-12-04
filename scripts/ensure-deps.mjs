// Runs before `npm run dev` / `npm run check`: a fresh git worktree has no node_modules yet,
// so install them once (from the lock file) instead of failing on a missing vite.
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (!existsSync(new URL('../node_modules/.bin/vite', import.meta.url))) {
  console.log('No node_modules here yet (new worktree?): running npm ci…');
  execSync('npm ci --no-audit --no-fund', { stdio: 'inherit', cwd: new URL('..', import.meta.url) });
}
