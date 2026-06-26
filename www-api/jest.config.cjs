module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  verbose: false,
  // Using pnpm: ensure node_modules resolution is standard; no extra setup needed.
};
