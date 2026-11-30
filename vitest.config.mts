import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": r("./"),
      // Paket server-only melempar error di luar React Server; di test pakai versi kosongnya.
      "server-only": r("./node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["lib/**/*.test.ts"],
  },
});
