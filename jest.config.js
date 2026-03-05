/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    moduleNameMapper: {
        '^@react-native-firebase/(.*)$': '<rootDir>/__mocks__/@react-native-firebase/$1',
        '\\.svg': '<rootDir>/__mocks__/svgMock.js',
    },
    transform: {
        '^.+\\.tsx?$': ['ts-jest', {
            tsconfig: 'tsconfig.json',
        }],
    },
    testMatch: ['**/__tests__/**/*.test.ts'],
};
