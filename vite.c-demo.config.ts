import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist-c-demo",
    rollupOptions: { input: { demo: "c-demo.html", art: "c-art.html" } },
  },
});
