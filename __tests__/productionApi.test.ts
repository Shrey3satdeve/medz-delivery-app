import {
    acceptOrderOnServer,
    requestPayoutOnServer,
    startKycVerificationOnServer,
    submitKycReviewOnServer,
    updateOrderStatusOnServer,
} from '../src/services/ProductionApi';

const { callable, httpsCallable } = require('@react-native-firebase/functions');

describe('ProductionApi', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        callable.mockResolvedValue({ data: { success: true } });
    });

    it('accepts an order through the rider function', async () => {
        await acceptOrderOnServer('order-1');
        expect(httpsCallable).toHaveBeenCalledWith('production-riderAcceptOrder');
        expect(callable).toHaveBeenCalledWith({ orderId: 'order-1' });
    });

    it('sends the delivery OTP with a status update', async () => {
        await updateOrderStatusOnServer('order-1', 'delivered', { deliveryOtp: '1234' });
        expect(httpsCallable).toHaveBeenCalledWith('production-riderUpdateOrderStatus');
        expect(callable).toHaveBeenCalledWith({ orderId: 'order-1', status: 'delivered', deliveryOtp: '1234' });
    });

    it('does not let extra fields replace the order ID or status', async () => {
        await updateOrderStatusOnServer('order-1', 'picked_up', { orderId: 'other', status: 'delivered' });
        expect(callable).toHaveBeenCalledWith({ orderId: 'order-1', status: 'picked_up' });
    });

    it('returns the withdrawal ID for a payout', async () => {
        callable.mockResolvedValue({ data: { success: true, withdrawalId: 'w-1', status: 'pending' } });
        const result = await requestPayoutOnServer({ amount: 500, upiId: 'rider@upi' });
        expect(result.withdrawalId).toBe('w-1');
    });

    it('sends the KYC document type and session', async () => {
        await startKycVerificationOnServer('aadhaar');
        expect(callable).toHaveBeenLastCalledWith({ docType: 'aadhaar' });
        await submitKycReviewOnServer();
        expect(callable).toHaveBeenLastCalledWith({ sessionId: null });
    });

    it('passes server errors to the caller', async () => {
        callable.mockRejectedValue(new Error('Insufficient wallet balance.'));
        await expect(requestPayoutOnServer({ amount: 500 })).rejects.toThrow('Insufficient wallet balance.');
    });
});
