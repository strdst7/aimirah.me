import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The app is served as a small HTML shell (with crawlable copy) plus external,
// content-hashed JS and CSS assets. Vite emits the module script with `defer`
// semantics, so the browser parses the page text first and caches the bundle
// separately from the HTML (budgeted by scripts/check-budget.mjs).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    assetsDir: "assets",
    cssCodeSplit: false,
  },
});
