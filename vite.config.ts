import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  base: "/portfolio.github.io/",
  plugins: [solid()],
  build: { outDir: "dist", emptyOutDir: true }
});
