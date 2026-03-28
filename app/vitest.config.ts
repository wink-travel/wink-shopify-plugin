import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

/**
 * Standalone Vitest configuration.
 * Does NOT include the Remix Vite plugin so that `.server` files and
 * route modules can be imported directly in tests without triggering
 * Remix's server/client boundary checks.
 */
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./app/__tests__/setup.ts"],
    include: ["app/**/__tests__/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["app/**/*.{ts,tsx}"],
      exclude: [
        "app/__tests__/**",
        "app/root.tsx",
        "app/entry.*.tsx",
        "app/shopify.server.ts",
        "app/db.server.ts",
      ],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
});
