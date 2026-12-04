import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

/** Session worktrees inside this folder (not the folder itself, which may be one of them). */
const worktrees = resolve(__dirname, '.claude/worktrees');

export default defineConfig({
  // Relative paths so the same build works on the web and inside the Capacitor shell.
  base: './',
  plugins: [react()],
  // Session worktrees live inside the project (.claude/worktrees): the dev server leaves them alone. Only the
  // ones below this folder: a server running in a worktree must still watch its own files.
  server: { port: 5310, strictPort: true, watch: { ignored: (p: string) => p.startsWith(worktrees) } },
});
