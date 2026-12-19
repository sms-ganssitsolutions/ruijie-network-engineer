import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Tests share one on-disk SQLite file; run them serially to avoid contention.
    fileParallelism: false,
  },
});
