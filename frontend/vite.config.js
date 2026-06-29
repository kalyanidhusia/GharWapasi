import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/GharWapasi/',
  plugins: [react()],
  server: {
    port: 3000
  }
});
