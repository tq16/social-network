import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/ws": { target: "ws://localhost:8080", ws: true },
      "/auth": { target: "http://localhost:8080", changeOrigin: true },
      "/profile": { target: "http://localhost:8080", changeOrigin: true },
      "/profiles": { target: "http://localhost:8080", changeOrigin: true },
    },
  },
});
