import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    // jsdom workers are heavy; a few at a time is faster and avoids start-up timeouts on Windows.
    maxWorkers: 4,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/stores/**", "src/features/**/lib/**"],
    },
  },
});
