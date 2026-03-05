import firestore from '@react-native-firebase/firestore';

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

    const batch = firestore().batch();
    const withdrawalRef = firestore().collection('withdrawals').doc();
    const walletRef = firestore().collection('wallets').doc(riderId);
    const txRef = firestore().collection('transactions').doc();

    const withdrawalData = {
        riderId,
        amount,
        paymentDetails,
        status: 'pending',
        requestedAt: firestore.FieldValue.serverTimestamp(),
    };

    batch.set(withdrawalRef, withdrawalData);

    // Note: We don't deduct balance immediately. 
    // Usually, we'd move it to a 'pending_withdrawal' field if we want to show it as "locked".
    // For now, we'll just record the transaction as 'pending' debit.

    batch.set(txRef, {
        riderId,
        amount: -amount,
        type: 'debit',
        reason: 'withdrawal_request',
        withdrawalId: withdrawalRef.id,
        status: 'pending',
        timestamp: firestore.FieldValue.serverTimestamp()
    });

    await batch.commit();
    return withdrawalRef.id;
};
