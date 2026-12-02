import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths so the same build works on the web and inside the Capacitor shell.
  base: './',
  plugins: [react()],
  server: { port: 5310, strictPort: true },
});
