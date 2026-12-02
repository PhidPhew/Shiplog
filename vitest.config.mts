import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The RLS suite shares one database connection, so run files one at a time.
    fileParallelism: false,
  },
});
