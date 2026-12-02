/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: o cliente abre pelo QR Code e pode "instalar" sem loja de apps
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg'],
      manifest: {
        name: 'CIMDP - Calculadora de dosagem',
        short_name: 'Dosagem',
        description: 'Calcule a dose certa de ração, medicamento e adubo e saiba quando comprar de novo.',
        lang: 'pt-BR',
        theme_color: '#2f6b3a',
        background_color: '#f3f5ef',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // A API nunca é guardada em cache: dose precisa vir sempre atualizada
        navigateFallbackDenylist: [/^\/api/],
      },
    }),
  ],
  server: {
    port: 5173,
    // Em desenvolvimento, /api vai para o NestJS
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/**/*.test.*'],
      // Meta definida pelo professor: 80% de cobertura
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
    },
  },
});
