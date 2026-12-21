import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/tutupelan/' : '/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
}));
