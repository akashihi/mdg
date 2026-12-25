import { defineConfig } from 'vite';

// Serves the production build for the browser tests the way default.conf does with nginx:
// unknown paths get index.html, /api/ goes to the backend without the prefix
export default defineConfig({
    preview: {
        host: '127.0.0.1',
        port: 4173,
        strictPort: true,
        proxy: {
            '/api/': { target: 'http://localhost:8080', rewrite: path => path.replace(/^\/api/, '') },
        },
    },
});
