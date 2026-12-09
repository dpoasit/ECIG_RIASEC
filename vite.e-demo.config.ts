import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { outDir: "dist-e-demo", rollupOptions: { input: "e-demo.html" } },
});
