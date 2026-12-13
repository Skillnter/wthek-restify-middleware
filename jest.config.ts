import type { Config } from "jest";

const config: Config = {
  // Restify checks that handlers are native async functions: keep them.
  transform: {
    "^.+\\.ts$": ["ts-jest", { tsconfig: { target: "es2022" } }],
  },
  testEnvironment: "node",
  roots: ["<rootDir>/test"],
  testMatch: ["<rootDir>/test/**/*.spec.ts"],
  collectCoverage: true,
  coverageDirectory: "coverage",
  moduleFileExtensions: ["ts", "tsx", "js"],
  verbose: true,
  collectCoverageFrom: ["src/**/*.ts"],
};

export default config;
