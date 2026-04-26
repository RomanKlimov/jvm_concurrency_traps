import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          highlight: ["react-syntax-highlighter"],
          motion: ["framer-motion"],
          react: ["react", "react-dom"],
        },
      },
    },
  },
  plugins: [react()],
});
