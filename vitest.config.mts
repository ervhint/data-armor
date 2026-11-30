import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local"); // absent in CI

export default defineConfig({ resolve: { tsconfigPaths: true }, test: { include: ["tests/**/*.test.ts"] } });
