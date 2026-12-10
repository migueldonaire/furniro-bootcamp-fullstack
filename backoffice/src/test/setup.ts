import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// In CI there is no .env: without this, app/api.ts has no baseUrl and the
// requests of the tests ("/auth/me") are not valid URLs outside the browser
vi.stubEnv("VITE_API_URL", "http://localhost:3000/api/v1");

afterEach(() => {
  cleanup();
});
