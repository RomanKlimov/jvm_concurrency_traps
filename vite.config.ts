import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("react-syntax-highlighter")) {
            return "highlight";
          }

          if (id.includes("framer-motion") || id.includes("motion-dom")) {
            return "motion";
          }

          if (id.includes("react") || id.includes("react-dom")) {
            return "react";
          }
        },
      },
    },
  },
  plugins: [react()],
});
