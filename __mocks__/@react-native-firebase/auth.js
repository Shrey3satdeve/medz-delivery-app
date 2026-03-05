// Mock for @react-native-firebase/auth
const mockAuth = {
    onAuthStateChanged: jest.fn(() => jest.fn()),
    signOut: jest.fn().mockResolvedValue(undefined),
    currentUser: { uid: 'mock-driver-uid' },
};

const authFn = jest.fn(() => mockAuth);
module.exports = authFn;
module.exports.default = authFn;
module.exports.__esModule = true;
