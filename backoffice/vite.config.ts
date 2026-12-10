/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Our component library (packages/ui) uses the React and the form libraries of this app, never its own
  resolve: { dedupe: ["react", "react-dom", "react-hook-form", "@hookform/resolvers", "zod"] },
  // Lightning CSS (comes with Vite) understands @custom-media: see src/styles/breakpoints.css
  css: { transformer: "lightningcss", lightningcss: { drafts: { customMedia: true } } },
  server: { port: 5174 }, // backoffice on 5174, so it can run at the same time as the shop
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    coverage: { reporter: ["text", "lcov"] }, // lcov for SonarQube Cloud
  },
});
