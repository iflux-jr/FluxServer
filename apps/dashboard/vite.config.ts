import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "../../internal/web/dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: "assets/licenses.txt" },
  },
  server: {
    host: "127.0.0.1",
    strictPort: true,
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
