import { defineConfig } from 'vitest/config';

// Unit tests: `npm test`. Only this checkout's own src, never a copy in a session worktree.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
