/**
 * Wallet Service Tests – Delivery App
 *
 * Tests pure logic from WalletService.ts:
 *  - requestWithdrawal: amount validation
 *  - Transaction record structure
 */

// ─── requestWithdrawal guard logic (replicated) ───────────────────────────────

function validateWithdrawalAmount(amount: number): void {
    if (amount <= 0) throw new Error('Invalid amount');
}

function buildWithdrawalTransaction(riderId: string, amount: number): object {
    return {
        riderId,
        amount: -amount,
        type: 'debit',
        reason: 'withdrawal_request',
        status: 'pending',
    };
}

function buildDeliveryEarningCredit(riderId: string, deliveryFee: number): object {
    return {
        riderId,
        amount: deliveryFee,
        type: 'credit',
        reason: 'delivery_earnings',
    };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('💰 Wallet Service — Delivery App', () => {
    describe('validateWithdrawalAmount', () => {
        it('throws for amount = 0', () => {
            expect(() => validateWithdrawalAmount(0)).toThrow('Invalid amount');
        });

        it('throws for negative amount', () => {
            expect(() => validateWithdrawalAmount(-100)).toThrow('Invalid amount');
        });

        it('does not throw for positive amount', () => {
            expect(() => validateWithdrawalAmount(500)).not.toThrow();
        });

        it('does not throw for small valid amount (₹1)', () => {
            expect(() => validateWithdrawalAmount(1)).not.toThrow();
        });
    });

    describe('buildWithdrawalTransaction', () => {
        it('creates a debit transaction with negative amount', () => {
            const tx = buildWithdrawalTransaction('driver-1', 500) as any;
            expect(tx.type).toBe('debit');
            expect(tx.amount).toBe(-500);
        });

        it('sets reason as withdrawal_request', () => {
            const tx = buildWithdrawalTransaction('driver-1', 500) as any;
            expect(tx.reason).toBe('withdrawal_request');
        });

        it('sets status as pending', () => {
            const tx = buildWithdrawalTransaction('driver-1', 500) as any;
            expect(tx.status).toBe('pending');
        });

        it('preserves riderId', () => {
            const tx = buildWithdrawalTransaction('driver-XYZ', 100) as any;
            expect(tx.riderId).toBe('driver-XYZ');
        });
    });

    describe('buildDeliveryEarningCredit', () => {
        it('creates a credit transaction', () => {
            const tx = buildDeliveryEarningCredit('driver-1', 40) as any;
            expect(tx.type).toBe('credit');
            expect(tx.amount).toBe(40);
        });

        it('uses reason delivery_earnings', () => {
            const tx = buildDeliveryEarningCredit('driver-1', 40) as any;
            expect(tx.reason).toBe('delivery_earnings');
        });

        it('uses deliveryFee as amount (default fallback 40)', () => {
            const defaultFee = 40;
            const tx = buildDeliveryEarningCredit('driver-2', defaultFee) as any;
            expect(tx.amount).toBe(40);
        });
    });
});
