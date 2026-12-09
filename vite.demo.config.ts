import { defineConfig } from 'vite';
export default defineConfig({base:'./',build:{outDir:'dist-r-demo',rollupOptions:{input:{demo:'r-demo.html',art:'r-art.html'}}}});
