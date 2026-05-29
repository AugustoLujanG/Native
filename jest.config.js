module.exports = {
    moduleFileExtensions: ["js", "json", "ts"],
    collectCoverageFrom: ["src/**/*.ts", "!**/node_modules/**"],
    coverageReporters: ["html", "text", "text-summary", "cobertura"],
    moduleNameMapper: {
        "^src/(.*)$": "<rootDir>/src/$1",
    },
    preset: "ts-jest",
    testEnvironment: "node",
    testMatch: ["**/*.spec.ts"],
    coverageDirectory: "coverage",
};
