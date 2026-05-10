import firestore from '@react-native-firebase/firestore';
import { acceptOrderOnServer, updateOrderStatusOnServer } from './ProductionApi';

export interface Order {
    id: string;
    items: any[];
    total: number;
    status: 'pending' | 'processing' | 'accepted' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';
    userAddress: string;
    userLocation?: { latitude: number; longitude: number };
    userName: string;
    userPhone: string;
    createdAt: any;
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
    pickupLocation?: string;
    deliveryOtp?: string;
    deliveryFee?: number;
    deliveredAt?: any;
    pickedUpAt?: any;
    acceptedAt?: any;
    cancellationReason?: string;
    issueReport?: string;
    deliveryNotes?: string;
    pickupOtp?: string;
    pickupVerifiedAt?: any;
    proofPhotoUrl?: string;
    cashCollected?: boolean;
    orderType?: string;
    pickupDistanceKm?: number;
    dropDistanceKm?: number;
    estimatedMinutes?: number;
}

export const DEFAULT_PICKUP_LOCATION = {
    name: 'Central Pharmacy Warehouse',
    address: '123, Health Avenue, Tech City, 560001',
    latitude: 21.1458,
    longitude: 79.0882,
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

export const getDeliveryPayout = (order?: Partial<Order> | null) => {
    if (!order) return 0;
    return Number(order.deliveryFee ?? 40);
};

export const getOrderTypeLabel = (order?: Partial<Order> | null) => {
    if (!order) return 'Delivery';
    if (order.orderType) return order.orderType;
    if (order.items?.length) {
        return `${order.items.length} item${order.items.length === 1 ? '' : 's'}`;
    }
    return 'Delivery';
};

export const getRouteMetrics = (
    order: Partial<Order> | null | undefined,
    driverLocation?: { latitude: number; longitude: number } | null,
    storeLocation?: { latitude: number; longitude: number }
) => {
    const pickupLat = order?.pickup?.location?.latitude ?? order?.userLocation?.latitude ?? storeLocation?.latitude ?? 0;
    const pickupLng = order?.pickup?.location?.longitude ?? order?.userLocation?.longitude ?? storeLocation?.longitude ?? 0;
    const dropLat = order?.dropoff?.location?.latitude ?? order?.userLocation?.latitude ?? 0;
    const dropLng = order?.dropoff?.location?.longitude ?? order?.userLocation?.longitude ?? 0;

    const pickupDistanceKm = driverLocation
        ? Number(calculateDistance(driverLocation.latitude, driverLocation.longitude, pickupLat, pickupLng).toFixed(1))
        : null;
    const dropDistanceKm = pickupLat && pickupLng && dropLat && dropLng
        ? Number(calculateDistance(pickupLat, pickupLng, dropLat, dropLng).toFixed(1))
        : null;
    const estimatedMinutes = pickupDistanceKm != null
        ? Math.max(8, Math.round((pickupDistanceKm + (dropDistanceKm ?? 0)) * 4.2))
        : null;

    return {
        pickupDistanceKm,
        dropDistanceKm,
        estimatedMinutes,
    };
};

// Fetch Store Location from Firestore
export const getStoreLocation = async () => {
    try {
        const doc = await firestore().collection('input').doc('store_config').get();
        if (doc.exists) {
            return doc.data() as typeof DEFAULT_PICKUP_LOCATION;
        }
    } catch (error: any) {
        console.error('Error fetching store location:', error.message || error);
    }
    return DEFAULT_PICKUP_LOCATION;
};

// Listen to available orders (Real-time)
export const subscribeToPendingOrders = (onUpdate: (orders: Order[]) => void) => {
    return firestore()
        .collection('orders')
        .where('status', 'in', ['pending', 'processing', 'pending_vendor', 'ready_for_pickup'])
        .orderBy('createdAt', 'desc')
        .onSnapshot(async snapshot => {
            const storeLocation = await getStoreLocation();

            const orders = snapshot.docs
                .filter(doc => !doc.data().driverId)
                .map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        ...data,
                        pickupLocation: data.pickup?.address || data.pickupLocation || storeLocation.address,
                    };
                }) as Order[];

            onUpdate(orders);
        }, error => {
            console.error('Error fetching pending orders:', error);
        });
};

// Accept an order
export const acceptOrder = async (orderId: string, driverId: string, driverDetails: { name: string, phone: string }) => {
    try {
        void driverId;
        void driverDetails;
        await acceptOrderOnServer(orderId);
        return true;
    } catch (error) {
        console.error('Error accepting order:', error);
        throw error;
    }
};

// Update Order Status (Pickup, Delivery)
export const updateOrderStatus = async (
    orderId: string,
    status: Order['status'],
    userId: string,
    extraUpdates: Record<string, any> = {}
) => {
    try {
        void userId;
        await updateOrderStatusOnServer(orderId, status, extraUpdates);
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
                ...doc.data(),
            })) as Order[];
            onUpdate(orders);
        }, error => {
            console.error('Error listening to earnings:', error);
        });
};
