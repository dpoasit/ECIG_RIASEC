import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { outDir: "dist-s-demo", rollupOptions: { input: "s-demo.html" } },
});
