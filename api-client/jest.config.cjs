module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        types: ['jest', 'node'],
      },
    }],
  },
  moduleNameMapper: {
    // Résout le package vers sa source : les tests tournent sans build préalable.
    '^npc-quests-shared-types$': '<rootDir>/../shared-types/index.ts',
  },
};
