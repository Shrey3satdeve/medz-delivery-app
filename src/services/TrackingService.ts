import database from '@react-native-firebase/database';
import auth from '@react-native-firebase/auth';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncPartnerDutyState } from './PartnerService';

const BACKGROUND_TRACKING_TASK = 'BACKGROUND_DRIVER_TRACKING';

export interface TrackingCoords {
    latitude: number;
    longitude: number;
    bearing?: number;
    speed?: number;
    timestamp: number;
}

// Global variable to keep track of current order being tracked
let currentOrderId: string | null = null;
let lastUpdateTime = 0;
const UPDATE_INTERVAL = 3000; // 3 seconds

// Register the background task
TaskManager.defineTask(BACKGROUND_TRACKING_TASK, async ({ data, error }: any) => {
    if (error) {
        console.error('Background Tracking Task Error:', error);
        return;
    }
    if (data) {
        const { locations } = data;
        const location = locations[0];

        // Retrieve orderId from storage as the variable might be lost in background context
        const orderId = await AsyncStorage.getItem('current_tracking_order_id');

        if (location && orderId) {
            await updateRTDB(orderId, location.coords);
        }
    }
});

const isValidCoordinate = (lat: any, lng: any): boolean => {
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (isNaN(latNum) || isNaN(lngNum)) return false;
    if (latNum < -90 || latNum > 90) return false;
    if (lngNum < -180 || lngNum > 180) return false;

    return true;
};

const updateRTDB = async (orderId: string, coords: any) => {
    const now = Date.now();

    // Throttle updates - only update every 5 seconds
    if (now - lastUpdateTime < UPDATE_INTERVAL) {
        return;
    }

    // Validate coordinates
    if (!isValidCoordinate(coords.latitude, coords.longitude)) {
        console.warn('Invalid coordinates detected:', coords);
        return;
    }

    try {
        console.log(`[TrackingService] Updating DB for Order ${orderId}:`, {
            lat: coords.latitude,
            lng: coords.longitude
        });

        await database().ref(`/live_tracking/${orderId}`).set({
            latitude: Number(coords.latitude),
            longitude: Number(coords.longitude),
            bearing: Number(coords.heading || 0),
            speed: Number(coords.speed || 0),
            timestamp: now,
        });

        const riderId = auth().currentUser?.uid;
        if (riderId) {
            await syncPartnerDutyState(riderId, {
                dutyMode: 'delivery',
                currentLocation: {
                    latitude: Number(coords.latitude),
                    longitude: Number(coords.longitude),
                },
                lastSeen: now,
            });
        }

        lastUpdateTime = now;
    } catch (err) {
        console.error('RTDB Update Error:', err);
    }
};

export const startTracking = async (orderId: string) => {
    console.log(`[TrackingService] Starting tracking for order: ${orderId}`);

    // Save to storage for background access
    await AsyncStorage.setItem('current_tracking_order_id', orderId);
    currentOrderId = orderId;

    // 1. Request Permissions
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') throw new Error('Foreground location permission denied');

    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
    // Note: Background permission is required for TaskManager to work when app is killed
    if (backgroundStatus !== 'granted') {
        console.warn('Background location permission denied. Tracking will only work while app is open.');
    }

    // 2. Start Background Tracking with high accuracy
    await Location.startLocationUpdatesAsync(BACKGROUND_TRACKING_TASK, {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 3000, // Reduced slightly to catch updates, throttled in logic
        distanceInterval: 5,
        foregroundService: {
            notificationTitle: "Medz Delivery",
            notificationBody: "Live tracking active",
            notificationColor: "#f97316",
        },
        activityType: Location.ActivityType.AutomotiveNavigation,
        showsBackgroundLocationIndicator: true,
        pausesUpdatesAutomatically: false,
    });

    const riderId = auth().currentUser?.uid;
    if (riderId) {
        await syncPartnerDutyState(riderId, {
            dutyMode: 'delivery',
            isOnline: true,
        });
    }
};

export const stopTracking = async () => {
    try {
        const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TRACKING_TASK);
        if (isRegistered) {
            await Location.stopLocationUpdatesAsync(BACKGROUND_TRACKING_TASK);
        }
    } catch (err) {
        console.error("Error stopping location updates:", err);
    }

    // Clear the stored order ID
    await AsyncStorage.removeItem('current_tracking_order_id');
    currentOrderId = null;
    lastUpdateTime = 0;

    const riderId = auth().currentUser?.uid;
    if (riderId) {
        await syncPartnerDutyState(riderId, {
            dutyMode: 'available',
        });
    }
    console.log('[TrackingService] Stopped tracking');
};
