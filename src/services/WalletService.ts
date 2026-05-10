import firestore from '@react-native-firebase/firestore';
import { requestPayoutOnServer } from './ProductionApi';

export interface Wallet {
    riderId: string;
    balance: number;
    totalEarned: number;
    updatedAt: any;
}

export interface Transaction {
    id: string;
    riderId: string;
    amount: number;
    type: 'credit' | 'debit';
    reason: string;
    orderId?: string;
    timestamp: any;
    status?: 'pending' | 'success' | 'failed';
}

export const subscribeToWallet = (riderId: string, onUpdate: (wallet: Wallet | null) => void) => {
    return firestore()
        .collection('wallets')
        .doc(riderId)
        .onSnapshot(doc => {
            if (doc.exists) {
                onUpdate(doc.data() as Wallet);
            } else {
                onUpdate(null);
            }
        }, err => console.error("Wallet subscription error:", err));
};

export const subscribeToTransactions = (riderId: string, onUpdate: (txs: Transaction[]) => void) => {
    return firestore()
        .collection('transactions')
        .where('riderId', '==', riderId)
        .orderBy('timestamp', 'desc')
        .limit(20)
        .onSnapshot(snapshot => {
            const txs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Transaction[];
            onUpdate(txs);
        }, err => console.error("Transactions subscription error:", err));
};

export const requestWithdrawal = async (riderId: string, amount: number, paymentDetails: any) => {
    if (amount <= 0) throw new Error("Invalid amount");
    void riderId;

    const result = await requestPayoutOnServer({
        amount,
        upiId: paymentDetails?.upiId || paymentDetails?.upi || null,
        bankAccount: paymentDetails?.accountNumber || paymentDetails?.bankAccount || null,
        ifsc: paymentDetails?.ifscCode || paymentDetails?.ifsc || null,
        accountHolderName: paymentDetails?.accountHolderName || null,
    });
    return result.withdrawalId;
};
