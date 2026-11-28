import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Parametrizable para GitHub Pages mediante variables de entorno en CI/CD
// o editando directamente los valores por defecto.
const site = process.env.SITE_URL || 'https://tu-usuario.github.io';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});
