import { defineConfig } from 'cypress';

/**
 * Testes de ponta a ponta no navegador (Cypress).
 * Antes de rodar: banco com o seed + API (npm run start:dev no backend)
 * + front (npm run dev). Depois: npm run cypress:run
 */
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    viewportWidth: 390, // celular: o cliente usa a calculadora pelo QR Code
    viewportHeight: 844,
    video: false,
    supportFile: false,
  },
});
