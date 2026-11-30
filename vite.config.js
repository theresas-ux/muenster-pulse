import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Web (GitHub Pages): served under /muenster-pulse/. Desktop (Electron): loaded from disk, so relative paths.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'desktop' ? './' : '/muenster-pulse/',
  build: { outDir: mode === 'desktop' ? 'dist-desktop' : 'dist' },
}));
