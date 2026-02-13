// jest.config.js
export default {
  displayName: 'backend',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  transform: {},
  moduleNameMapper: {},
  collectCoverageFrom: [
    'backend/**/*.js',
    '!backend/index.js',
    '!backend/fake-data.js',
    '!backend/migrations/**',
  ],
  testTimeout: 30000,
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  verbose: true,
};
