/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Only for the tests: the library is not built on its own,
// the shop and the backoffice read its code directly.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    coverage: {
      reporter: ["text", "lcov"], // lcov for SonarQube Cloud
      include: ["src/**"],
      exclude: ["src/**/*.stories.tsx"], // the Storybook examples are not app code
    },
  },
});
