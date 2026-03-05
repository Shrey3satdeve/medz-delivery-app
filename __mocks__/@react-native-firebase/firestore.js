// Mock for @react-native-firebase/firestore
const serverTimestamp = jest.fn(() => 'MOCK_TIMESTAMP');
const increment = jest.fn((val) => ({ _increment: val }));
const FieldValue = { serverTimestamp, increment };

const mockTransaction = {
    get: jest.fn(),
    update: jest.fn(),
    set: jest.fn(),
};

const mockBatch = {
    set: jest.fn(),
    update: jest.fn(),
    commit: jest.fn().mockResolvedValue(undefined),
};

const mockDocRef = {
    get: jest.fn().mockResolvedValue({ exists: false, data: () => null }),
    set: jest.fn().mockResolvedValue(undefined),
    update: jest.fn().mockResolvedValue(undefined),
    onSnapshot: jest.fn(() => jest.fn()),
};

const mockCollectionRef = {
    doc: jest.fn(() => mockDocRef),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    onSnapshot: jest.fn(() => jest.fn()),
    get: jest.fn().mockResolvedValue({ empty: true, docs: [] }),
};

const mockFirestore = jest.fn(() => ({
    collection: jest.fn(() => mockCollectionRef),
    runTransaction: jest.fn(async (fn) => fn(mockTransaction)),
    batch: jest.fn(() => mockBatch),
}));

mockFirestore.FieldValue = FieldValue;

module.exports = mockFirestore;
module.exports.default = mockFirestore;
module.exports.__esModule = true;
