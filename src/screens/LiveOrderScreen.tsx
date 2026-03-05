import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Linking, Alert, ActivityIndicator, ScrollView, TextInput, Animated } from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { theme } from '../theme';
import { Phone, MapPin, Navigation, Package, ArrowRight, CheckCircle, ArrowLeft, ShoppingCart, Lock, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Order, updateOrderStatus, getStoreLocation, DEFAULT_PICKUP_LOCATION } from '../services/OrderService';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { startTracking, stopTracking } from '../services/TrackingService';

const { width, height } = Dimensions.get('window');
import { useLanguage } from '../services/LanguageContext';

type OrderStatus = 'accepted' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';

export const LiveOrderScreen = () => {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const { orderId } = route.params || {};

    const [order, setOrder] = useState<Order | null>(null);
    const [status, setStatus] = useState<OrderStatus>('accepted');
    const [loading, setLoading] = useState(false);
    const [pickupLocation, setPickupLocation] = useState(DEFAULT_PICKUP_LOCATION);
    const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number } | null>(null);

    // Checklist State
    const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

    // OTP State
    const [otp, setOtp] = useState('');
    const [otpVerified, setOtpVerified] = useState(false);

    // UI State
    const [detailsExpanded, setDetailsExpanded] = useState(true);
    const mapRef = useRef<MapView>(null);

    useEffect(() => {
        const fetchLocation = async () => {
            const loc = await getStoreLocation();
            if (loc) setPickupLocation(loc);
        };
        fetchLocation();
    }, []);

    useEffect(() => {
        if (!orderId) return;
        const unsubscribe = firestore().collection('orders').doc(orderId).onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data() as Order;
                if (data.status === 'delivered' && status !== 'delivered') {
                    Alert.alert(t('order_delivered'), t('completed'), [{ text: t('go_to_dashboard'), onPress: () => navigation.navigate('Dashboard') }]);
                }
                if (data.status === 'cancelled' && status !== 'cancelled') {
                    Alert.alert(t('order_cancelled'), t('back_to_dashboard'), [{ text: t('go_to_dashboard'), onPress: () => navigation.navigate('Dashboard') }]);
                }
                setOrder({ ...data, id: doc.id });
                if (data.status) setStatus(data.status as OrderStatus);
            }
        });
        return () => unsubscribe();
    }, [orderId, status]);

    useEffect(() => {
        if (!orderId || status === 'delivered') return;
        const init = async () => {
            await startTracking(orderId).catch(console.error);
        };
        init();
        return () => {
            stopTracking();
        };
    }, [orderId, status]);

    useEffect(() => {
        let subscription: Location.LocationSubscription | null = null;
        const startWatching = async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;
            subscription = await Location.watchPositionAsync(
                { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5 },
                (loc) => setDriverLocation(loc.coords)
            );
        };
        startWatching();
        return () => subscription?.remove();
    }, []);

    const handleCall = () => order?.userPhone ? Linking.openURL(`tel:${order.userPhone}`) : Alert.alert(t('no_phone'), t('unavailable'));

    const handleNavigate = () => {
        if (!order) return;
        const isPickup = status === 'accepted';
        let targetLat = isPickup ? (order.pickup?.location?.latitude || pickupLocation.latitude) : (order.dropoff?.location?.latitude || order.userLocation?.latitude);
        let targetLng = isPickup ? (order.pickup?.location?.longitude || pickupLocation.longitude) : (order.dropoff?.location?.longitude || order.userLocation?.longitude);
        if (targetLat && targetLng) Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${targetLat},${targetLng}`);
    };

    const toggleItem = (index: number) => {
        if (!order) return;
        if (status === 'accepted') {
            const storeLat = order.pickup?.location?.latitude || pickupLocation.latitude;
            const storeLng = order.pickup?.location?.longitude || pickupLocation.longitude;
            if (driverLocation && storeLat && storeLng) {
                const R = 6371e3;
                const dLat = (storeLat - driverLocation.latitude) * Math.PI / 180;
                const dLon = (storeLng - driverLocation.longitude) * Math.PI / 180;
                const a = Math.sin(dLat / 2) ** 2 + Math.cos(driverLocation.latitude * Math.PI / 180) * Math.cos(storeLat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
                const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                if (dist > 100) return Alert.alert(t('too_far'), t('within_100m', { dist: Math.round(dist) }));
            } else if (!driverLocation) return Alert.alert(t('location_unknown'), t('waiting_gps'));
        }
        setCheckedItems(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const handleOtpChange = (text: string) => {
        setOtp(text);
        // ✅ Fix: Only verify if order has a real OTP — no '1234' fallback
        if (order?.deliveryOtp && text === order.deliveryOtp) setOtpVerified(true);
        else setOtpVerified(false);
    };

    const handleNextStep = async () => {
        if (!order || loading) return;
        if (status === 'accepted' && !order.items?.every((_, i) => checkedItems[i])) return Alert.alert(t('check_items'), t('verify_items_pickup'));
        if (status === 'out_for_delivery' && !otpVerified) return Alert.alert(t('verify_otp'), t('enter_correct_otp'));

        setLoading(true);
        try {
            const flow: OrderStatus[] = ['picked_up', 'out_for_delivery', 'delivered'];
            const currentIndex = (['accepted', 'picked_up', 'out_for_delivery'] as OrderStatus[]).indexOf(status);
            const nextStatus = flow[currentIndex];
            await updateOrderStatus(order.id, nextStatus, (order as any).userId);
            if (nextStatus === 'delivered') navigation.replace('Main');
        } catch (error) {
            Alert.alert(t('error'), t('update_failed')); // update_failed might be missing, using fallback
        } finally {
            setLoading(false);
        }
    };

    if (!order) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

    return (
        <View style={styles.container}>
            {/* Map Background */}
            <MapView
                ref={mapRef}
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                initialRegion={{
                    latitude: driverLocation?.latitude || pickupLocation.latitude,
                    longitude: driverLocation?.longitude || pickupLocation.longitude,
                    latitudeDelta: 0.015,
                    longitudeDelta: 0.0121,
                }}
                showsUserLocation={true}
                showsCompass={false}
            >
                {status === 'accepted' ? (
                    <Marker coordinate={{ latitude: pickupLocation.latitude, longitude: pickupLocation.longitude }} title="Store" />
                ) : (
                    order.dropoff && <Marker coordinate={{ latitude: order.dropoff.location.latitude, longitude: order.dropoff.location.longitude }} title="User" />
                )}
                {driverLocation && (
                    <Polyline
                        coordinates={[
                            { latitude: driverLocation.latitude, longitude: driverLocation.longitude },
                            status === 'accepted' ? { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude } : { latitude: order.dropoff?.location.latitude || 0, longitude: order.dropoff?.location.longitude || 0 }
                        ]}
                        strokeColor="#111827" strokeWidth={4}
                    />
                )}
            </MapView>

            {/* Floating Header */}
            <View style={styles.floatingHeader}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backFab}>
                    <ArrowLeft size={22} color="#0f172a" />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.orderIdText}>#{order.id.slice(-6).toUpperCase()}</Text>
                    <View style={styles.liveBadge}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>{t('live')}</Text>
                    </View>
                </View>
            </View>

            {/* Floating Action Buttons */}
            <View style={styles.fabContainer}>
                <TouchableOpacity style={styles.fab} onPress={handleCall}>
                    <Phone size={22} color={theme.colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.fab, { backgroundColor: theme.colors.primary }]} onPress={handleNavigate}>
                    <Navigation size={22} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* Bottom Sheet Detail */}
            <View style={[styles.bottomSheet, !detailsExpanded && { height: 160 }]}>
                <TouchableOpacity
                    style={styles.sheetHandle}
                    onPress={() => setDetailsExpanded(!detailsExpanded)}
                    activeOpacity={1}
                >
                    <View style={styles.dragPill} />
                </TouchableOpacity>

                <ScrollView showsVerticalScrollIndicator={false} style={styles.sheetContent}>
                    {/* Status Stepper */}
                    <View style={styles.stepper}>
                        <View style={styles.step}>
                            <View style={[styles.stepCircle, { backgroundColor: theme.colors.successLight }]}><CheckCircle size={16} color={theme.colors.primary} /></View>
                            <Text style={styles.stepText}>{t('accepted')}</Text>
                        </View>
                        <View style={[styles.stepLine, status !== 'accepted' && { backgroundColor: theme.colors.primary }]} />
                        <View style={styles.step}>
                            <View style={[styles.stepCircle, status !== 'accepted' && { backgroundColor: theme.colors.successLight }]}>
                                <Package size={16} color={status === 'accepted' ? theme.colors.textSecondary : theme.colors.primary} />
                            </View>
                            <Text style={styles.stepText}>{t('picked')}</Text>
                        </View>
                        <View style={[styles.stepLine, status === 'delivered' && { backgroundColor: theme.colors.primary }]} />
                        <View style={styles.step}>
                            <View style={[styles.stepCircle, status === 'delivered' && { backgroundColor: theme.colors.successLight }]}>
                                <MapPin size={16} color={status === 'delivered' ? theme.colors.primary : theme.colors.textSecondary} />
                            </View>
                            <Text style={styles.stepText}>{t('delivered')}</Text>
                        </View>
                    </View>

                    {/* Address Card & User Info */}
                    <View style={styles.addressCard}>
                        <View style={styles.userInfoRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.label}>{status === 'accepted' ? t('pickup_from') : t('deliver_to')}</Text>
                                <Text style={styles.targetName}>{status === 'accepted' ? (pickupLocation.name) : (order.userName)}</Text>
                            </View>
                            {!status.includes('accepted') && (
                                <View style={styles.userBadge}>
                                    <Text style={styles.userBadgeText}>{t('customer')}</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.targetAddress} numberOfLines={2}>
                            {status === 'accepted' ? (pickupLocation.address) : (order.userAddress)}
                        </Text>

                        {(status !== 'accepted' && order.userPhone) && (
                            <View style={styles.contactInfo}>
                                <Phone size={14} color={theme.colors.textSecondary} />
                                <Text style={styles.contactText}>{order.userPhone}</Text>
                            </View>
                        )}
                    </View>

                    {detailsExpanded && (
                        <>
                            {/* Order Summary (Always Visible) */}
                            <View style={styles.summarySection}>
                                <Text style={styles.sectionTitle}>{t('order_summary')}</Text>
                                <View style={styles.itemsList}>
                                    {order.items?.map((item, idx) => (
                                        <View key={idx} style={styles.summaryItem}>
                                            <View style={styles.itemMain}>
                                                <Text style={styles.itemNameText}>{item.name}</Text>
                                                <Text style={styles.itemQtyText}>x {item.quantity || 1}</Text>
                                            </View>
                                            {status === 'accepted' && (
                                                <TouchableOpacity style={styles.miniCheck} onPress={() => toggleItem(idx)}>
                                                    <View style={[styles.checkbox, checkedItems[idx] && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }]}>
                                                        {checkedItems[idx] && <CheckCircle size={10} color="#fff" />}
                                                    </View>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    ))}
                                </View>
                                {status === 'accepted' && (
                                    <View style={styles.pickupHint}>
                                        <Package size={14} color={theme.colors.primary} />
                                        <Text style={styles.pickupHintText}>{t('verify_n_items', { count: order.items?.length })}</Text>
                                    </View>
                                )}
                            </View>

                            {status === 'out_for_delivery' && (
                                <View style={styles.otpBox}>
                                    <Text style={styles.sectionTitle}>{t('enter_customer_otp')}</Text>
                                    <View style={styles.otpInputRow}>
                                        <TextInput
                                            style={[styles.otpInput, otpVerified && { borderColor: theme.colors.primary, backgroundColor: theme.colors.successLight }]}
                                            placeholder={t('otp_placeholder_4')}
                                            keyboardType="number-pad"
                                            maxLength={4}
                                            value={otp}
                                            onChangeText={handleOtpChange}
                                        />
                                        {otpVerified && <CheckCircle size={24} color={theme.colors.primary} />}
                                    </View>
                                </View>
                            )}
                        </>
                    )}
                </ScrollView>

                {/* Main Action Footer */}
                <View style={styles.actionFooter}>
                    <TouchableOpacity
                        style={[styles.mainActionBtn, (!otpVerified && status === 'out_for_delivery') || (status === 'accepted' && !order.items?.every((_, i) => checkedItems[i])) ? styles.disabledBtn : {}]}
                        onPress={handleNextStep}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <Text style={styles.actionBtnText}>
                                    {status === 'accepted' ? t('swipe_pickup') : status === 'picked_up' ? t('start_delivery') : status === 'out_for_delivery' ? t('complete_order') : t('completed')}
                                </Text>
                                <ArrowRight size={20} color="#fff" />
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f1f5f9' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    map: { flex: 1 },
    floatingHeader: {
        position: 'absolute', top: 56, left: 20, right: 20,
        flexDirection: 'row', alignItems: 'center', gap: 14,
    },
    backFab: {
        width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15, shadowRadius: 12, elevation: 5,
    },
    headerInfo: {
        flex: 1, height: 48, borderRadius: 24, backgroundColor: '#fff',
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15, shadowRadius: 12, elevation: 5,
    },
    orderIdText: { fontWeight: '900', color: '#0f172a', fontSize: 16, letterSpacing: 0.5 },
    liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fef2f2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ef4444' },
    liveText: { fontSize: 10, fontWeight: '900', color: '#ef4444', letterSpacing: 0.5 },
    fabContainer: { position: 'absolute', right: 20, top: 124, gap: 14 },
    fab: {
        width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15, shadowRadius: 12, elevation: 5,
    },
    bottomSheet: {
        position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#fff',
        borderTopLeftRadius: 36, borderTopRightRadius: 36,
        paddingBottom: 40, maxHeight: height * 0.75,
        shadowColor: '#000', shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1, shadowRadius: 20, elevation: 20,
    },
    sheetHandle: { width: '100%', height: 32, alignItems: 'center', justifyContent: 'center' },
    dragPill: { width: 48, height: 5, borderRadius: 3, backgroundColor: '#cbd5e1' },
    sheetContent: { paddingHorizontal: 24, paddingTop: 10 },
    stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
    step: { alignItems: 'center', gap: 6 },
    stepCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
    stepText: { fontSize: 11, fontWeight: '800', color: '#64748b' },
    stepLine: { flex: 1, height: 3, backgroundColor: '#f1f5f9', marginHorizontal: 12, marginTop: -18, borderRadius: 2 },
    addressCard: {
        backgroundColor: '#f8fafc', borderRadius: 24, padding: 20, marginBottom: 24,
        borderWidth: 1, borderColor: '#e2e8f0',
    },
    label: { fontSize: 10, fontWeight: '900', color: '#64748b', letterSpacing: 1, marginBottom: 8 },
    targetName: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 4 },
    targetAddress: { fontSize: 14, color: '#475569', lineHeight: 20 },
    checklist: { marginBottom: 20 },
    sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 14 },
    checkItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    checkbox: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center' },
    itemName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
    otpBox: { marginBottom: 24 },
    otpInputRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    otpInput: { flex: 1, height: 56, backgroundColor: '#f1f5f9', borderRadius: 16, paddingHorizontal: 20, fontSize: 20, fontWeight: '900', color: '#0f172a', borderWidth: 2, borderColor: 'transparent', letterSpacing: 4 },
    actionFooter: { paddingHorizontal: 24, marginTop: 10 },
    mainActionBtn: {
        backgroundColor: theme.colors.primary, height: 64, borderRadius: 20,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
        shadowColor: theme.colors.primary, shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
    },
    disabledBtn: { opacity: 0.6 },
    actionBtnText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
    // New Styles
    userInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
    userBadge: { backgroundColor: theme.colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    userBadgeText: { fontSize: 10, fontWeight: '800', color: theme.colors.primary, textTransform: 'uppercase' },
    contactInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
    contactText: { fontSize: 14, fontWeight: '700', color: theme.colors.text },
    summarySection: { marginBottom: 20 },
    itemsList: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 12 },
    summaryItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#EDF2F7' },
    itemMain: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', marginRight: 15 },
    itemNameText: { fontSize: 14, fontWeight: '600', color: theme.colors.text },
    itemQtyText: { fontSize: 14, fontWeight: '800', color: theme.colors.primary },
    miniCheck: { padding: 4 },
    pickupHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: theme.colors.successLight, padding: 10, borderRadius: 10 },
    pickupHintText: { fontSize: 12, fontWeight: '600', color: theme.colors.primary }
});


