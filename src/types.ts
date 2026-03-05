export interface DriverUser {
    uid: string;
    name: string;
    phone: string;
    email: string;
    isAvailable: boolean;
    currentLocation?: {
        latitude: number;
        longitude: number;
    };
}

export interface OrderItem {
    product: {
        id: string;
        name: string;
        price: number;
        brand?: string;
    };
    quantity: number;
}

export interface DeliveryOrder {
    id: string;
    // User Info
    userId: string;
    userName: string;
    userEmail: string;
    userPhone: string;
    userAddress: string;
    userLocation: {
        latitude: number;
        longitude: number;
    } | null;
    // Order Details
    items: OrderItem[];
    total: number;
    date: string;
    // Status: pending → processing → accepted → picked_up → out_for_delivery → delivered → cancelled
    status: 'pending' | 'processing' | 'accepted' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';
    createdAt: any;
    // Driver Info
    driverId: string | null;
    driverName: string | null;
    driverPhone: string | null;
    driverLocation: {
        latitude: number;
        longitude: number;
    } | null;
    // Timestamps
    acceptedAt: any;
    pickedUpAt: any;
    deliveredAt: any;
    cancellationReason: string | null;
}
