import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import localExperiment from './scripts/local-experiment.mjs';
export default defineConfig({
  plugins: [react(), localExperiment()],
  server: { fs: { deny: ['**/.git/**', '**/.env*', '**/实验数据/**'] } },
  base: "./",
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        r: "r-demo.html",
        i: "i-demo.html",
        c: "c-demo.html",
        a: "a-demo.html",
        s: "s-demo.html",
        e: "e-demo.html",
      },
    },
  },
});
