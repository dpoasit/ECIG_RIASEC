import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist-a-demo",
    rollupOptions: { input: { demo: "a-demo.html", art: "a-art.html" } },
  },
});
