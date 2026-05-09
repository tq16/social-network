import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/ws": { target: "ws://localhost:8080", ws: true },
      "/auth": { target: "http://localhost:8080", changeOrigin: true },
      "/follow": { target: "http://localhost:8080", changeOrigin: true },
      "/follow-requests": { target: "http://localhost:8080", changeOrigin: true },
      "/messages": { target: "http://localhost:8080", changeOrigin: true },
      "/users": { target: "http://localhost:8080", changeOrigin: true },
      "/posts": { target: "http://localhost:8080", changeOrigin: true },
      "/feed": { target: "http://localhost:8080", changeOrigin: true },
      "/uploads": { target: "http://localhost:8080", changeOrigin: true },
      "/profile/me": { target: "http://localhost:8080", changeOrigin: true },
      "/profile/me/privacy": { target: "http://localhost:8080", changeOrigin: true },
      "/profiles": { target: "http://localhost:8080", changeOrigin: true },
    },
  },
});


