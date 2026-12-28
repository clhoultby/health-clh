import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is built to dist/ and served by Cloudflare Workers as static assets.
// There is no API: everything the tracker stores lives in the browser.
export default defineConfig({
  plugins: [react()],
});
