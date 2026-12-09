import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist-i-demo",
    rollupOptions: { input: { demo: "i-demo.html", art: "i-art.html" } },
  },
});
