import { useState, useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';

interface LocationData {
    latitude: number;
    longitude: number;
}

interface UseLocationTrackingOptions {
    enabled: boolean;
    intervalMs?: number;
    onLocationUpdate?: (location: LocationData) => void;
}

export const useLocationTracking = ({
    enabled,
    intervalMs = 10000, // Default: update every 10 seconds
    onLocationUpdate
}: UseLocationTrackingOptions) => {
    const [location, setLocation] = useState<LocationData | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isTracking, setIsTracking] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const requestPermissions = useCallback(async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setError('Location permission denied');
                return false;
            }
            return true;
        } catch (err) {
            setError('Failed to request location permission');
            return false;
        }
    }, []);

    const getCurrentLocation = useCallback(async () => {
        try {
            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High
            });
            const coords = {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude
            };
            setLocation(coords);
            onLocationUpdate?.(coords);
            return coords;
        } catch (err) {
            setError('Failed to get location');
            return null;
        }
    }, [onLocationUpdate]);

    const startTracking = useCallback(async () => {
        const hasPermission = await requestPermissions();
        if (!hasPermission) return;

        setIsTracking(true);
        setError(null);

        // Get initial location
        await getCurrentLocation();

        // Start interval for periodic updates
        intervalRef.current = setInterval(async () => {
            await getCurrentLocation();
        }, intervalMs);
    }, [requestPermissions, getCurrentLocation, intervalMs]);

    const stopTracking = useCallback(() => {
        setIsTracking(false);
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (enabled) {
            startTracking();
        } else {
            stopTracking();
        }

        return () => {
            stopTracking();
        };
    }, [enabled, startTracking, stopTracking]);

    return {
        location,
        error,
        isTracking,
        startTracking,
        stopTracking,
        getCurrentLocation
    };
};
