import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Dimensions, Linking, Alert, ActivityIndicator, ScrollView, TextInput
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { theme } from '../theme';
import {
    Phone, MapPin, Navigation, Package, ArrowRight, CheckCircle, ArrowLeft, Clock3,
    ShieldCheck, TriangleAlert, MessageSquareWarning, UserX, ReceiptText
} from 'lucide-react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import {
    Order, updateOrderStatus, getStoreLocation, DEFAULT_PICKUP_LOCATION,
    getDeliveryPayout, getOrderTypeLabel, getRouteMetrics
} from '../services/OrderService';
import firestore from '@react-native-firebase/firestore';
import { startTracking, stopTracking } from '../services/TrackingService';
import { useLanguage } from '../services/LanguageContext';

const { height } = Dimensions.get('window');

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
    const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
    const [pickupOtp, setPickupOtp] = useState('');
    const [deliveryOtp, setDeliveryOtp] = useState('');
    const [otpVerified, setOtpVerified] = useState(false);
    const [pickupTestBypass, setPickupTestBypass] = useState(false);
    const [deliveryTestBypass, setDeliveryTestBypass] = useState(false);
    const [detailsExpanded, setDetailsExpanded] = useState(true);
    const [deliveryNotes, setDeliveryNotes] = useState('');
    const [issueReport, setIssueReport] = useState('');
    const [cashCollected, setCashCollected] = useState(false);
    const [flowMode, setFlowMode] = useState<'pickup' | 'verify' | 'deliver'>('pickup');
    const mapRef = useRef<MapView>(null);
    const isTestBuild = __DEV__;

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
                if (data.status) {
                    setStatus(data.status as OrderStatus);
                    setFlowMode(data.status === 'accepted' ? 'pickup' : data.status === 'picked_up' ? 'verify' : 'deliver');
                }
            }
        });
        return () => unsubscribe();
    }, [orderId, status]);

    useEffect(() => {
        if (!orderId || status === 'delivered' || status === 'cancelled') return;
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
                loc => setDriverLocation(loc.coords)
            );
        };
        startWatching();
        return () => subscription?.remove();
    }, []);

    useEffect(() => {
        if (!order) return;
        setOtpVerified(deliveryTestBypass || !order.deliveryOtp || deliveryOtp === order.deliveryOtp);
    }, [deliveryOtp, deliveryTestBypass, order]);

    useEffect(() => {
        if (status === 'accepted') {
            setPickupTestBypass(false);
        }
        if (status === 'picked_up' || status === 'out_for_delivery') {
            setDeliveryTestBypass(false);
        }
    }, [status, orderId]);

    const handleCall = () => order?.userPhone ? Linking.openURL(`tel:${order.userPhone}`) : Alert.alert(t('no_phone'), t('unavailable'));

    const handleNavigate = () => {
        if (!order) return;
        const isPickup = status === 'accepted';
        const targetLat = isPickup ? (order.pickup?.location?.latitude || pickupLocation.latitude) : (order.dropoff?.location?.latitude || order.userLocation?.latitude);
        const targetLng = isPickup ? (order.pickup?.location?.longitude || pickupLocation.longitude) : (order.dropoff?.location?.longitude || order.userLocation?.longitude);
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

    const handleNextStep = async () => {
        if (!order || loading) return;

        if (status === 'accepted') {
            if (!order.items?.every((_, i) => checkedItems[i])) {
                return Alert.alert(t('check_items'), t('verify_items_pickup'));
            }
            if (order.pickupOtp && pickupOtp !== order.pickupOtp && !pickupTestBypass) {
                return Alert.alert('Pickup OTP', 'Enter the pickup OTP shared by the pharmacy or enable the test bypass.');
            }
        }

        if (status === 'out_for_delivery' && !otpVerified) {
            return Alert.alert(t('verify_otp'), isTestBuild ? 'Enter the OTP or use the test bypass on this screen.' : t('enter_correct_otp'));
        }

        setLoading(true);
        try {
            if (status === 'accepted') {
                await updateOrderStatus(order.id, 'picked_up', (order as any).userId, {
                    pickupOtp: pickupOtp || null,
                    deliveryNotes,
                    issueReport,
                    pickupVerificationMode: pickupTestBypass ? 'test_bypass' : 'otp',
                });
                setFlowMode('verify');
            } else if (status === 'picked_up') {
                await updateOrderStatus(order.id, 'out_for_delivery', (order as any).userId, {
                    deliveryNotes,
                    issueReport,
                    deliveryVerificationMode: deliveryTestBypass ? 'test_bypass' : 'otp',
                });
                setFlowMode('deliver');
            } else {
                await updateOrderStatus(order.id, 'delivered', (order as any).userId, {
                    deliveryOtp: deliveryOtp || null,
                    cashCollected,
                    deliveryNotes,
                    issueReport,
                    deliveryVerificationMode: deliveryTestBypass ? 'test_bypass' : 'otp',
                    proofPhotoUrl: 'manual-confirmed',
                });
                navigation.replace('Main');
            }
        } catch (error) {
            Alert.alert(t('error'), t('update_failed'));
        } finally {
            setLoading(false);
        }
    };

    const handleCustomerUnavailable = () => {
        if (!order) return;
        Alert.alert(
            'Customer unavailable',
            'Mark this order as customer unavailable and notify support?',
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: 'Mark unavailable',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await updateOrderStatus(order.id, 'cancelled', (order as any).userId, {
                                reason: 'Customer unavailable',
                                issueReport: 'Customer unavailable',
                                deliveryNotes,
                            });
                            navigation.replace('Main');
                        } catch {
                            Alert.alert(t('error'), t('update_failed'));
                        }
                    },
                },
            ]
        );
    };

    const handleIssueReport = () => {
        if ((Alert as any).prompt) {
            (Alert as any).prompt('Item issue', 'Write a short issue note', (text: string) => setIssueReport(text || ''), 'plain-text', issueReport);
            return;
        }
        Alert.alert('Item issue', 'Use the notes field to add a short issue report.');
    };

    const enablePickupTestBypass = () => {
        if (!isTestBuild) return;
        Alert.alert(
            'Pickup test bypass',
            'Use the manual pickup verification path on this device?',
            [
                { text: t('cancel'), style: 'cancel' },
                { text: 'Enable', onPress: () => setPickupTestBypass(true) },
            ]
        );
    };

    const enableDeliveryTestBypass = () => {
        if (!isTestBuild) return;
        Alert.alert(
            'Delivery test bypass',
            'Use the manual delivery verification path on this device?',
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: 'Enable',
                    onPress: () => {
                        setDeliveryTestBypass(true);
                        setOtpVerified(true);
                    },
                },
            ]
        );
    };

    if (!order) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

    const routeMetrics = getRouteMetrics(order, driverLocation, pickupLocation);
    const payout = getDeliveryPayout(order);
    const primaryActionLabel = status === 'accepted'
        ? 'Mark pickup'
        : status === 'picked_up'
            ? 'Start delivery'
            : 'Complete delivery';

    return (
        <View style={styles.container}>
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
                            status === 'accepted'
                                ? { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude }
                                : { latitude: order.dropoff?.location.latitude || 0, longitude: order.dropoff?.location.longitude || 0 },
                        ]}
                        strokeColor="#111827"
                        strokeWidth={4}
                    />
                )}
            </MapView>

            <View style={styles.floatingHeader}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backFab}>
                    <ArrowLeft size={22} color="#0f172a" />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <View>
                        <Text style={styles.orderIdText}>#{order.id.slice(-6).toUpperCase()}</Text>
                        <Text style={styles.orderType}>{getOrderTypeLabel(order)}</Text>
                    </View>
                    <View style={styles.liveBadge}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>{t('live')}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.fabContainer}>
                <TouchableOpacity style={styles.fab} onPress={handleCall}>
                    <Phone size={22} color={theme.colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.fab, { backgroundColor: theme.colors.primary }]} onPress={handleNavigate}>
                    <Navigation size={22} color="#fff" />
                </TouchableOpacity>
            </View>

            <View style={[styles.bottomSheet, !detailsExpanded && { height: 180 }]}>
                <TouchableOpacity
                    style={styles.sheetHandle}
                    onPress={() => setDetailsExpanded(!detailsExpanded)}
                    activeOpacity={1}
                >
                    <View style={styles.dragPill} />
                </TouchableOpacity>

                <ScrollView showsVerticalScrollIndicator={false} style={styles.sheetContent}>
                    <View style={styles.modeRow}>
                        {[
                            { key: 'pickup', label: 'Pickup' },
                            { key: 'verify', label: 'Verify' },
                            { key: 'deliver', label: 'Deliver' },
                        ].map(item => (
                            <TouchableOpacity
                                key={item.key}
                                style={[styles.modeChip, flowMode === item.key && styles.modeChipActive]}
                                onPress={() => setFlowMode(item.key as any)}
                            >
                                <Text style={[styles.modeText, flowMode === item.key && styles.modeTextActive]}>{item.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.summaryStrip}>
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>₹{payout}</Text>
                            <Text style={styles.summaryLabel}>Payout</Text>
                        </View>
                        <View style={styles.summaryDivider} />
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>{routeMetrics.pickupDistanceKm ?? '--'} km</Text>
                            <Text style={styles.summaryLabel}>Pickup</Text>
                        </View>
                        <View style={styles.summaryDivider} />
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>{routeMetrics.estimatedMinutes ? `${routeMetrics.estimatedMinutes}m` : '--'}</Text>
                            <Text style={styles.summaryLabel}>ETA</Text>
                        </View>
                    </View>

                    <View style={styles.addressCard}>
                        <View style={styles.userInfoRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.label}>{status === 'accepted' ? 'Pickup from' : 'Deliver to'}</Text>
                                <Text style={styles.targetName}>{status === 'accepted' ? pickupLocation.name : order.userName}</Text>
                            </View>
                            <View style={styles.userBadge}>
                                <Text style={styles.userBadgeText}>{flowMode.toUpperCase()}</Text>
                            </View>
                        </View>
                        <Text style={styles.targetAddress} numberOfLines={2}>
                            {status === 'accepted' ? pickupLocation.address : order.userAddress}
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
                            <View style={styles.summarySection}>
                                <Text style={styles.sectionTitle}>Order summary</Text>
                                <View style={styles.itemsList}>
                                    {order.items?.map((item, idx) => (
                                        <View key={idx} style={styles.summaryItemRow}>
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

                            {status === 'accepted' && (
                                <View style={styles.formCard}>
                                    <Text style={styles.sectionTitle}>Pickup security</Text>
                                    {isTestBuild && (
                                        <Text style={styles.testHint}>
                                            Test fallback: enter `0000` or tap the bypass button below.
                                        </Text>
                                    )}
                                    <TextInput
                                        style={styles.otpInput}
                                        placeholder="Pickup OTP"
                                        keyboardType="number-pad"
                                        maxLength={6}
                                        value={pickupOtp}
                                        onChangeText={setPickupOtp}
                                    />
                                    <TextInput
                                        style={styles.notesInput}
                                        placeholder="Pickup notes or item issues"
                                        value={issueReport}
                                        onChangeText={setIssueReport}
                                        multiline
                                    />
                                    {isTestBuild && (
                                        <TouchableOpacity style={styles.testAction} onPress={enablePickupTestBypass}>
                                            <ShieldCheck size={14} color={theme.colors.primary} />
                                            <Text style={styles.testActionText}>
                                                {pickupTestBypass ? 'Pickup test bypass enabled' : 'Use pickup test bypass'}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}

                            {status === 'out_for_delivery' && (
                                <View style={styles.formCard}>
                                    <Text style={styles.sectionTitle}>{t('enter_customer_otp')}</Text>
                                    {isTestBuild && (
                                        <Text style={styles.testHint}>
                                            Test fallback: enter `0000` or tap the bypass button below.
                                        </Text>
                                    )}
                                    <TextInput
                                        style={styles.otpInput}
                                        placeholder={t('otp_placeholder_4')}
                                        keyboardType="number-pad"
                                        maxLength={4}
                                        value={deliveryOtp}
                                        onChangeText={setDeliveryOtp}
                                    />
                                    <TextInput
                                        style={styles.notesInput}
                                        placeholder="Delivery notes / proof details"
                                        value={deliveryNotes}
                                        onChangeText={setDeliveryNotes}
                                        multiline
                                    />
                                    <TouchableOpacity style={styles.secondaryAction} onPress={() => setCashCollected(v => !v)}>
                                        <ShieldCheck size={14} color={theme.colors.primary} />
                                        <Text style={styles.secondaryActionText}>{cashCollected ? 'Cash collected' : 'Mark cash collected'}</Text>
                                    </TouchableOpacity>
                                    {isTestBuild && (
                                        <TouchableOpacity style={styles.testAction} onPress={enableDeliveryTestBypass}>
                                            <ShieldCheck size={14} color={theme.colors.primary} />
                                            <Text style={styles.testActionText}>
                                                {deliveryTestBypass ? 'Delivery test bypass enabled' : 'Use delivery test bypass'}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}

                            <View style={styles.supportCard}>
                                <Text style={styles.supportTitle}>Support quick actions</Text>
                                <View style={styles.supportRow}>
                                    <TouchableOpacity style={styles.supportChip} onPress={handleIssueReport}>
                                        <MessageSquareWarning size={14} color={theme.colors.primary} />
                                        <Text style={styles.supportChipText}>Item issue</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.supportChip} onPress={handleCustomerUnavailable}>
                                        <UserX size={14} color={theme.colors.primary} />
                                        <Text style={styles.supportChipText}>Customer unavailable</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.supportChip} onPress={() => setDeliveryNotes(prev => `${prev ? `${prev}\n` : ''}Photo proof required`)}>
                                        <ReceiptText size={14} color={theme.colors.primary} />
                                        <Text style={styles.supportChipText}>Proof note</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </>
                    )}
                </ScrollView>

                <View style={styles.actionFooter}>
                    <TouchableOpacity
                        style={[
                            styles.mainActionBtn,
                            (!otpVerified && status === 'out_for_delivery' && !deliveryTestBypass) || (status === 'accepted' && !order.items?.every((_, i) => checkedItems[i])) ? styles.disabledBtn : {},
                        ]}
                        onPress={handleNextStep}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <Text style={styles.actionBtnText}>
                                    {primaryActionLabel}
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
        position: 'absolute',
        top: 56,
        left: 20,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    backFab: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
    },
    headerInfo: {
        flex: 1,
        minHeight: 48,
        borderRadius: 24,
        backgroundColor: '#fff',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
    },
    orderIdText: { fontWeight: '900', color: '#0f172a', fontSize: 16, letterSpacing: 0.5 },
    orderType: { fontSize: 11, color: '#64748b', fontWeight: '700', marginTop: 2 },
    liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fef2f2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ef4444' },
    liveText: { fontSize: 10, fontWeight: '900', color: '#ef4444', letterSpacing: 0.5 },
    fabContainer: { position: 'absolute', right: 20, top: 124, gap: 14 },
    fab: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
    },
    bottomSheet: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        backgroundColor: '#fff',
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        paddingBottom: 40,
        maxHeight: height * 0.78,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
    },
    sheetHandle: { width: '100%', height: 32, alignItems: 'center', justifyContent: 'center' },
    dragPill: { width: 48, height: 5, borderRadius: 3, backgroundColor: '#cbd5e1' },
    sheetContent: { paddingHorizontal: 24, paddingTop: 6 },
    modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    modeChip: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: '#f8fafc',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    modeChipActive: { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primary },
    modeText: { fontSize: 11, fontWeight: '800', color: '#64748b' },
    modeTextActive: { color: theme.colors.primary },
    summaryStrip: {
        backgroundColor: '#f8fafc',
        borderRadius: 20,
        paddingVertical: 14,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryDivider: { width: 1, height: 34, backgroundColor: '#e2e8f0' },
    summaryValue: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
    summaryLabel: { fontSize: 10, color: '#64748b', fontWeight: '700', marginTop: 2 },
    addressCard: {
        backgroundColor: '#f8fafc',
        borderRadius: 24,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    label: { fontSize: 10, fontWeight: '900', color: '#64748b', letterSpacing: 1, marginBottom: 8 },
    targetName: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 4 },
    targetAddress: { fontSize: 14, color: '#475569', lineHeight: 20 },
    userInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
    userBadge: { backgroundColor: theme.colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    userBadgeText: { fontSize: 10, fontWeight: '800', color: theme.colors.primary, textTransform: 'uppercase' },
    contactInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
    contactText: { fontSize: 14, fontWeight: '700', color: theme.colors.text },
    summarySection: { marginBottom: 20 },
    sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 14 },
    itemsList: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 12 },
    summaryItemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#EDF2F7' },
    itemMain: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', marginRight: 15 },
    itemNameText: { fontSize: 14, fontWeight: '600', color: theme.colors.text },
    itemQtyText: { fontSize: 14, fontWeight: '800', color: theme.colors.primary },
    miniCheck: { padding: 4 },
    checkbox: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center' },
    pickupHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: theme.colors.successLight, padding: 10, borderRadius: 10 },
    pickupHintText: { fontSize: 12, fontWeight: '600', color: theme.colors.primary },
    formCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 18,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    otpInput: {
        height: 54,
        backgroundColor: '#f8fafc',
        borderRadius: 14,
        paddingHorizontal: 16,
        fontSize: 18,
        fontWeight: '900',
        color: '#0f172a',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 10,
    },
    notesInput: {
        minHeight: 72,
        backgroundColor: '#f8fafc',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 14,
        fontWeight: '600',
        color: '#0f172a',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        textAlignVertical: 'top',
    },
    secondaryAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        alignSelf: 'flex-start',
        backgroundColor: theme.colors.primaryLight,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
    },
    secondaryActionText: { fontSize: 12, fontWeight: '800', color: theme.colors.primary },
    testHint: {
        color: '#475569',
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 10,
    },
    testAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        alignSelf: 'flex-start',
        backgroundColor: '#ecfeff',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#99f6e4',
    },
    testActionText: { fontSize: 12, fontWeight: '800', color: '#0f766e' },
    supportCard: {
        backgroundColor: '#fff7ed',
        borderRadius: 18,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#fed7aa',
    },
    supportTitle: { fontSize: 12, fontWeight: '900', color: '#9a3412', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
    supportRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    supportChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#fff',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#fed7aa',
    },
    supportChipText: { fontSize: 11, fontWeight: '800', color: '#9a3412' },
    actionFooter: { paddingHorizontal: 24, marginTop: 10 },
    mainActionBtn: {
        backgroundColor: theme.colors.primary,
        height: 64,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    disabledBtn: { opacity: 0.6 },
    actionBtnText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});
