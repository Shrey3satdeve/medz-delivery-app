import firestore from '@react-native-firebase/firestore';
import { DeliveryOrder } from '../types';

// Store active subscription for cleanup
let activeUnsubscribe: (() => void) | null = null;

/**
 * Subscribe to orders with real-time updates
 * @param driverId - Current driver's ID
 * @param filter - 'pending' for new orders, 'my_orders' for driver's assigned orders
 * @param onData - Callback with updated orders array
 * @param onError - Error callback
 */
export const subscribeToOrders = (
    driverId: string,
    filter: 'pending' | 'my_orders',
    onData: (orders: DeliveryOrder[]) => void,
    onError: (error: Error) => void
): (() => void) => {
    // Unsubscribe from previous listener if exists
    if (activeUnsubscribe) {
        activeUnsubscribe();
    }

    const ordersRef = firestore().collection('orders');
    let q: any = ordersRef;

    if (filter === 'pending') {
        // Get all pending orders (available for pickup)
        // Note: Removed orderBy to avoid needing a composite index
        q = ordersRef.where('status', '==', 'pending');
    } else {
        // Get orders assigned to this driver
        // Note: 'in' query supports up to 10 values
        q = ordersRef
            .where('driverId', '==', driverId)
            .where('status', 'in', ['accepted', 'picked_up', 'out_for_delivery', 'delivered']);
    }

    // Subscribe to real-time updates
    const unsubscribe = q.onSnapshot(
        (snapshot: any) => {
            const orders: DeliveryOrder[] = snapshot.docs.map((doc: any) => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                } as unknown as DeliveryOrder;
            });
            // ... (rest of sorting)
            onData(orders);
        },
        (error: any) => {
            console.error('Firestore subscription error:', error);
            if (error.code === 'failed-precondition') {
                console.warn('Firestore index might be missing.');
            }
            onError(error);
        }
    );

    activeUnsubscribe = unsubscribe;
    return unsubscribe;
};

/**
 * Update order status and assign driver info
 */
export const updateOrderStatus = async (
    orderId: string,
    newStatus: DeliveryOrder['status'],
    driver: { uid: string; name: string; phone: string }
): Promise<void> => {
    const orderRef = firestore().collection('orders').doc(orderId);

    const updateData: any = {
        status: newStatus,
    };

    // Assign driver info when accepting
    if (newStatus === 'accepted') {
        updateData.driverId = driver.uid;
        updateData.driverName = driver.name;
        updateData.driverPhone = driver.phone;
        updateData.acceptedAt = firestore.FieldValue.serverTimestamp();
    } else if (newStatus === 'picked_up') {
        updateData.pickedUpAt = firestore.FieldValue.serverTimestamp();
    } else if (newStatus === 'out_for_delivery') {
        updateData.outForDeliveryAt = firestore.FieldValue.serverTimestamp();
    } else if (newStatus === 'delivered') {
        updateData.deliveredAt = firestore.FieldValue.serverTimestamp();
    }

    await orderRef.update(updateData);
};

/**
 * Update driver's current location on an order
 */
export const updateDriverLocation = async (
    orderId: string,
    location: { latitude: number; longitude: number }
): Promise<void> => {
    const orderRef = firestore().collection('orders').doc(orderId);
    await orderRef.update({
        driverLocation: location,
    });
};

/**
 * Cleanup - unsubscribe from active listener
 */
export const unsubscribeFromOrders = (): void => {
    if (activeUnsubscribe) {
        activeUnsubscribe();
        activeUnsubscribe = null;
    }
};

