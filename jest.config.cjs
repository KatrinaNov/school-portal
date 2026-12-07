/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.test.js", "**/*.test.js"],
  roots: ["<rootDir>/src/quiz-engine"],
  moduleFileExtensions: ["js"],
  collectCoverageFrom: ["src/quiz-engine/quizEngine.js"],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov"],
};
