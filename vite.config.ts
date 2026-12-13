import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : l'application de bureau ouvre dist/index.html directement depuis le disque.
  base: './',
});
