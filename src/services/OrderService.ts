import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

export interface Order {
    id: string;
    items: any[];
    total: number;
    status: 'pending' | 'processing' | 'accepted' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';
    userAddress: string;
    userLocation?: { latitude: number; longitude: number }; // Legacy field
    userName: string;
    userPhone: string;
    createdAt: any;
    // New fields from User App structure
    pickup?: {
        name: string;
        address: string;
        location: { latitude: number; longitude: number };
        phone: string;
    };
    dropoff?: {
        name: string;
        address: string;
        location: { latitude: number; longitude: number };
        phone: string;
    };
    pickupLocation?: string; // Keep for backward compatibility/types
    deliveryOtp?: string;
    deliveryFee?: number;     // ✅ Driver payout per delivery (distinct from customer-facing order.total)
    deliveredAt?: any;
    pickedUpAt?: any;
    acceptedAt?: any;         // ✅ Timestamp when driver accepted the order (used for duty time calculation)
    cancellationReason?: string;
}

export const DEFAULT_PICKUP_LOCATION = {
    name: "Central Pharmacy Warehouse",
    address: "123, Health Avenue, Tech City, 560001",
    latitude: 21.1458,
    longitude: 79.0882
};

// Distance calculation utility (Haversine formula)
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

// Fetch Store Location from Firestore
export const getStoreLocation = async () => {
    try {
        const doc = await firestore().collection('input').doc('store_config').get();
        if (doc.exists) {
            return doc.data() as typeof DEFAULT_PICKUP_LOCATION;
        }
    } catch (error: any) {
        console.error("Error fetching store location:", error.message || error);
    }
    return DEFAULT_PICKUP_LOCATION;
};

// Listen to available orders (Real-time)
// NOTE: We intentionally do NOT filter by driverId in Firestore because orders created
// while the driver is offline may have driverId=undefined (not null), which would be
// missed by `.where('driverId', '==', null)`. We filter client-side instead.
export const subscribeToPendingOrders = (onUpdate: (orders: Order[]) => void) => {
    return firestore()
        .collection('orders')
        .where('status', 'in', ['pending', 'processing'])
        .orderBy('createdAt', 'desc')
        .onSnapshot(async snapshot => {
            const storeLocation = await getStoreLocation();

            const orders = snapshot.docs
                .filter(doc => !doc.data().driverId)  // Client-side: skip orders already claimed
                .map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        ...data,
                        pickupLocation: data.pickup?.address || data.pickupLocation || storeLocation.address
                    };
                }) as Order[];

            onUpdate(orders);
        }, error => {
            console.error("Error fetching pending orders:", error);
        });
};

// Accept an order
export const acceptOrder = async (orderId: string, driverId: string, driverDetails: { name: string, phone: string }) => {
    try {
        await firestore().runTransaction(async (transaction) => {
            const orderRef = firestore().collection('orders').doc(orderId);
            const doc = await transaction.get(orderRef);

            if (!doc.exists) throw new Error("Order does not exist");
            const orderData = doc.data();
            if (!['pending', 'processing'].includes(orderData?.status)) throw new Error("Order already accepted by another driver");
            if (orderData?.driverId) throw new Error("Order already has a driver");

            // Fetch driver rating
            let driverRating = 4.8; // Default
            try {
                const partnerDoc = await transaction.get(firestore().collection('partners').doc(driverId));
                if (partnerDoc.exists) {
                    driverRating = partnerDoc.data()?.rating || 4.8;
                }
            } catch (e) {
                console.log("Error fetching partner rating:", e);
            }

            transaction.update(orderRef, {
                status: 'accepted',
                driverId: driverId,
                driverName: driverDetails.name,
                driverPhone: driverDetails.phone,
                driverRating: driverRating,
                acceptedAt: firestore.FieldValue.serverTimestamp(), // ✅ Track when order was accepted
            });

            // Also update the user's private order copy so they can track it
            const userId = doc.data()?.userId;
            if (userId) {
                const userOrderRef = firestore().collection('users').doc(userId).collection('orders').doc(orderId);
                transaction.update(userOrderRef, {
                    status: 'accepted',
                    driverId: driverId,
                    driverName: driverDetails.name,
                    driverPhone: driverDetails.phone,
                    driverRating: driverRating,
                });
            }
        });
        return true;
    } catch (error) {
        console.error("Error accepting order:", error);
        throw error;
    }
};

// Update Order Status (Pickup, Delivery)
export const updateOrderStatus = async (orderId: string, status: Order['status'], userId: string) => {
    try {
        await firestore().runTransaction(async (transaction) => {
            const orderRef = firestore().collection('orders').doc(orderId);
            const userOrderRef = userId ? firestore().collection('users').doc(userId).collection('orders').doc(orderId) : null;
            const riderId = auth().currentUser?.uid;

            const orderDoc = await transaction.get(orderRef);
            if (!orderDoc.exists) throw new Error("Order not found");
            const orderData = orderDoc.data();

            const updateData: any = { status };
            if (status === 'picked_up') updateData.pickedUpAt = firestore.FieldValue.serverTimestamp();
            if (status === 'delivered') {
                updateData.deliveredAt = firestore.FieldValue.serverTimestamp();

                // CREDIT RIDER WALLET
                if (riderId) {
                    const walletRef = firestore().collection('wallets').doc(riderId);
                    const txRef = firestore().collection('transactions').doc();

                    const deliveryEarnings = orderData?.deliveryFee || 40; // Fallback to base fee

                    transaction.set(walletRef, {
                        riderId,
                        balance: firestore.FieldValue.increment(deliveryEarnings),
                        totalEarned: firestore.FieldValue.increment(deliveryEarnings),
                        updatedAt: firestore.FieldValue.serverTimestamp()
                    }, { merge: true });

                    transaction.set(txRef, {
                        riderId,
                        amount: deliveryEarnings,
                        type: 'credit',
                        reason: 'delivery_earnings',
                        orderId,
                        timestamp: firestore.FieldValue.serverTimestamp()
                    });
                }
            }

            transaction.update(orderRef, updateData);
            if (userOrderRef) {
                transaction.update(userOrderRef, { status });
            }
        });
        return true;
    } catch (error) {
        console.error(`Error updating order to ${status}:`, error);
        throw error;
    }
};

// Listen to Earnings History (Real-time)
export const subscribeToEarningsHistory = (driverId: string, onUpdate: (orders: Order[]) => void) => {
    return firestore()
        .collection('orders')
        .where('driverId', '==', driverId)
        .where('status', 'in', ['delivered', 'cancelled'])
        .orderBy('createdAt', 'desc')
        .onSnapshot(snapshot => {
            const orders = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Order[];
            onUpdate(orders);
        }, error => {
            console.error("Error listening to earnings:", error);
        });
};
