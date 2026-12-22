const callable = jest.fn();
const httpsCallable = jest.fn(() => callable);

module.exports = {
    __esModule: true,
    default: () => ({ httpsCallable }),
    callable,
    httpsCallable,
};
