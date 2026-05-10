import React, { useEffect, useRef, useState } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { NavigationContainer, createNavigationContainerRef, CommonActions } from '@react-navigation/native';
import {
    LoginScreen, LiveOrderScreen,
    RegistrationScreen,
    KYCVerificationScreen, AadhaarBenefitsScreen, AadhaarVerificationScreen,
    VehicleSelectionScreen, LanguageSelectionScreen, WaitingApprovalScreen,
    TermsAndConditionsScreen, WithdrawalScreen,
} from '../screens';
import { MainTabNavigator } from './MainTabNavigator';
import { theme } from '../theme';
import { LanguageProvider } from '../services/LanguageContext';
import * as Notifications from 'expo-notifications';
import { Vibration, ActivityIndicator, View, Platform } from 'react-native';
import { subscribeToPendingOrders, Order } from '../services/OrderService';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

export type RootStackParamList = {
    LanguageSelection: undefined;
    Login: undefined;
    Registration: undefined;
    WaitingApproval: undefined;
    KYCVerification: undefined;
    AadhaarBenefits: undefined;
    AadhaarVerification: undefined;
    VehicleSelection: undefined;
    Main: undefined;
    LiveOrder: { orderId: string };
    TermsAndConditions: undefined;
    Dashboard: undefined;
    AvailableOrders: undefined;
    Profile: undefined;
    Earnings: undefined;
    Withdrawal: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

// Configure Notifications
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// ─── Auth Gate Hook ───
const useAuthGate = () => {
    const [state, setState] = useState<{
        loading: boolean;
        initialRoute: keyof RootStackParamList;
    }>({ loading: true, initialRoute: 'LanguageSelection' });

    useEffect(() => {
        const unsubAuth = auth().onAuthStateChanged(async user => {
            console.log('[AuthGate] Event! User UID:', user ? user.uid : 'Guest');

            if (!user) {
                setState({ loading: false, initialRoute: 'Login' });
                if (navigationRef.isReady()) {
                    navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
                }
                return;
            }

            try {
                const partnerDoc = await firestore().collection('partners').doc(user.uid).get();
                let target: keyof RootStackParamList = 'Registration';

                if (!partnerDoc.exists) {
                    console.log('[AuthGate] New User - Target: Registration');
                    target = 'Registration';
                } else {
                    const d = partnerDoc.data()!;
                    console.log('[AuthGate] Partner status:', d.status);
                    if (d.status === 'approved') {
                        target = 'Main';
                    } else if (d.status === 'pending' || d.status === 'under_review' || d.status === 'pending_review') {
                        target = 'WaitingApproval';
                    } else if (d.status === 'rejected') {
                        target = 'Registration';
                    } else {
                        target = 'WaitingApproval';
                    }
                }

                setState({ loading: false, initialRoute: target });

                if (navigationRef.isReady()) {
                    console.log('[AuthGate] Resetting Navigation to:', target);
                    navigationRef.dispatch(
                        CommonActions.reset({
                            index: 0,
                            routes: [{ name: target }],
                        })
                    );
                }
            } catch (err: any) {
                console.error('[AuthGate] Firestore Error:', err.code || err.message);
                if (err.code === 'permission-denied') {
                    setState({ loading: false, initialRoute: 'Registration' });
                    if (navigationRef.isReady()) {
                        navigationRef.reset({ index: 0, routes: [{ name: 'Registration' }] });
                    }
                } else {
                    setState({ loading: false, initialRoute: 'Login' });
                    if (navigationRef.isReady()) {
                        navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
                    }
                }
            }
        });
        return () => unsubAuth();
    }, []);

    return state;
};

// ─── Notification Setup ───
const setupNotifications = async () => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }
    if (finalStatus !== 'granted') {
        console.warn('[Notifications] Permission not granted!');
        return;
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('orders', {
            name: 'New Orders',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: theme.colors.primary,
            lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
            sound: 'default',
        });
    }
};

export const AppNavigator = () => {
    const { loading, initialRoute } = useAuthGate();
    const lastOrderIdRef = useRef<string | null>(null);
    const [currentUser, setCurrentUser] = useState<any>(null);

    useEffect(() => {
        setupNotifications();

        // ── Notification Tap Listener ──────────────────────────
        // When user taps a notification, navigate directly to LiveOrder
        const responseSub = Notifications.addNotificationResponseReceivedListener(response => {
            const orderId = response.notification.request.content.data?.orderId as string | undefined;
            console.log('[Notifications] Tapped, orderId:', orderId);
            if (orderId && navigationRef.isReady()) {
                navigationRef.navigate('LiveOrder', { orderId });
            }
        });

        // Track auth state to re-subscribe to orders after re-login
        const unsubAuth = auth().onAuthStateChanged(user => {
            setCurrentUser(user ?? null);
        });

        return () => {
            responseSub.remove();
            unsubAuth();
        };
    }, []);

    useEffect(() => {
        if (!currentUser) return;

        console.log('[AppNavigator] Subscribing to orders for:', currentUser.uid);
        const unsubscribe = subscribeToPendingOrders((orders: Order[]) => {
            if (orders.length > 0) {
                const latestOrder = orders[0];
                console.log('[AppNavigator] New Orders List detected, count:', orders.length);

                if (lastOrderIdRef.current !== latestOrder.id) {
                    console.log('[AppNavigator] Triggering notification for Order:', latestOrder.id);
                    triggerNewOrderAlert(latestOrder);
                    lastOrderIdRef.current = latestOrder.id;
                }
            } else {
                lastOrderIdRef.current = null;
            }
        });
        return () => unsubscribe();
    }, [currentUser?.uid]);

    const triggerNewOrderAlert = async (order: Order) => {
        Vibration.vibrate([0, 500, 200, 500]);
        await Notifications.scheduleNotificationAsync({
            content: {
                title: '🚨 New Delivery Request!',
                body: `New order from ${order.pickupLocation || 'Pharmacy'}. Tap to view!`,
                data: { orderId: order.id },
            },
            trigger: null, // immediate
        });
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D1B2A' }}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    return (
        <LanguageProvider>
            <NavigationContainer ref={navigationRef}>
                <Stack.Navigator
                    key={initialRoute}
                    initialRouteName={initialRoute}
                    screenOptions={{
                        headerShown: false,
                        cardStyle: { backgroundColor: theme.colors.background },
                    }}
                >
                    <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
                    <Stack.Screen name="Login" component={LoginScreen} />
                    <Stack.Screen name="Registration" component={RegistrationScreen} />
                    <Stack.Screen name="VehicleSelection" component={VehicleSelectionScreen} />
                    <Stack.Screen name="WaitingApproval" component={WaitingApprovalScreen} />
                    <Stack.Screen name="TermsAndConditions" component={TermsAndConditionsScreen} />
                    <Stack.Screen name="AadhaarBenefits" component={AadhaarBenefitsScreen} />
                    <Stack.Screen name="AadhaarVerification" component={AadhaarVerificationScreen} />
                    <Stack.Screen name="KYCVerification" component={KYCVerificationScreen} />
                    <Stack.Screen name="Main" component={MainTabNavigator} />
                    <Stack.Screen name="LiveOrder" component={LiveOrderScreen} />
                    <Stack.Screen name="Withdrawal" component={WithdrawalScreen} />

                    {/* Shadow routes for backward compatibility */}
                    <Stack.Screen name="Dashboard" component={MainTabNavigator} />
                    <Stack.Screen name="AvailableOrders" component={MainTabNavigator} />
                    <Stack.Screen name="Profile" component={MainTabNavigator} />
                    <Stack.Screen name="Earnings" component={MainTabNavigator} />
                </Stack.Navigator>
            </NavigationContainer>
        </LanguageProvider>
    );
};
