// vitest.config.ts
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "."),
    },
  },

  test: {
    environment: "node",

    setupFiles: ["./tests/setup.ts"],

    include: ["tests/**/*.test.ts"],

    // Integration tests share a local database.
    fileParallelism: false,

    reporters: ["verbose"],
  },
});
