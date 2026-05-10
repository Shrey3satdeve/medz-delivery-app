import React, { useEffect, useState, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, Alert, RefreshControl, Animated, Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { theme } from '../theme';
import {
    Order, subscribeToPendingOrders, acceptOrder,
    getStoreLocation, DEFAULT_PICKUP_LOCATION, calculateDistance, getDeliveryPayout, getOrderTypeLabel, getRouteMetrics
} from '../services/OrderService';
import { useNavigation } from '@react-navigation/native';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { Star, MapPin, IndianRupee, Timer, Navigation, ChevronRight, Package, ArrowLeft, RefreshCw, X, Clock, Zap, ChevronLeft } from 'lucide-react-native';
import { useLanguage } from '../services/LanguageContext';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

export const AvailableOrdersScreen = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [storeLocation, setStoreLocation] = useState(DEFAULT_PICKUP_LOCATION);
    const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const currentUser = auth().currentUser;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.12, duration: 800, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const loadOrders = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                setDriverLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
            }
            const loc = await getStoreLocation();
            if (loc) setStoreLocation(loc);
            const unsub = subscribeToPendingOrders((updatedOrders) => {
                setOrders(updatedOrders);
                setLoading(false);
                setRefreshing(false);
            });
            return unsub;
        } catch {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        let unsub: (() => void) | undefined;
        loadOrders().then(fn => { if (fn) unsub = fn; });
        return () => { if (unsub) unsub(); };
    }, []);

    const onRefresh = () => { setRefreshing(true); loadOrders(); };

    const handleAccept = async (order: Order) => {
        if (!currentUser) return;
        setProcessingId(order.id);
        try {
            // Fetch partner's real name from Firestore
            let partnerName = t('medz_driver');
            try {
                const partnerDoc = await firestore().collection('partners').doc(currentUser.uid).get();
                if (partnerDoc.exists) partnerName = partnerDoc.data()?.name || partnerName;
            } catch (_) { }

            await acceptOrder(order.id, currentUser.uid, {
                name: partnerName,
                phone: currentUser.phoneNumber || t('unknown'),
            });
            // ✅ Fix: navigate to LiveOrder (not Dashboard)
            navigation.navigate('LiveOrder', { orderId: order.id });
        } catch {
            Alert.alert(t('error'), t('order_taken_error'));
        } finally {
            setProcessingId(null);
        }
    };

    const getDistance = (order: Order) => {
        const lat = order.pickup?.location?.latitude || order.userLocation?.latitude || storeLocation.latitude;
        const lng = order.pickup?.location?.longitude || order.userLocation?.longitude || storeLocation.longitude;
        return driverLocation
            ? calculateDistance(driverLocation.latitude, driverLocation.longitude, lat, lng).toFixed(1)
            : '–';
    };

    const getTime = (order: Order) => {
        if (order.createdAt?.toDate) {
            return new Date(order.createdAt.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return t('just_now');
    };

    const renderCard = ({ item, index }: { item: Order; index: number }) => {
        const dist = getDistance(item);
        const isProcessing = processingId === item.id;
        const route = getRouteMetrics(item, driverLocation, storeLocation);
        const payout = getDeliveryPayout(item);

        return (
            <View style={styles.card}>
                {/* card top accent bar */}
                <View style={styles.cardAccent} />

                {/* ── Order Header ── */}
                <View style={styles.cardHeader}>
                    <View style={styles.orderTag}>
                        <Package size={12} color={GREEN} strokeWidth={2.5} />
                        <Text style={styles.orderTagText}>{t('order_hash')}#{item.id.slice(-4).toUpperCase()}</Text>
                    </View>
                    <View style={styles.earningPill}>
                        <IndianRupee size={12} color="#fff" strokeWidth={2.5} />
                        <Text style={styles.earningAmt}>₹{payout}</Text>
                    </View>
                </View>

                <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{getOrderTypeLabel(item)}</Text>
                    </View>
                    <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{route.pickupDistanceKm != null ? `${route.pickupDistanceKm} km pickup` : `${dist} km pickup`}</Text>
                    </View>
                    <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{route.estimatedMinutes ? `ETA ${route.estimatedMinutes}m` : 'Fast lane'}</Text>
                    </View>
                </View>

                {/* ── Route ── */}
                <View style={styles.route}>
                    {/* pickup */}
                    <View style={styles.routeRow}>
                        <View style={[styles.routeDot, { backgroundColor: GREEN }]} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.routeLabel}>{t('pickup').toUpperCase()}</Text>
                            <Text style={styles.routeName}>{storeLocation.name}</Text>
                            <Text style={styles.routeAddr} numberOfLines={1}>{item.pickupLocation || storeLocation.address}</Text>
                        </View>
                    </View>
                    {/* dashed line */}
                    <View style={styles.dashedLine}>
                        {[0, 1, 2, 3, 4].map(i => <View key={i} style={styles.dash} />)}
                    </View>
                    {/* drop */}
                    <View style={styles.routeRow}>
                        <View style={[styles.routeDot, { backgroundColor: YELLOW, borderRadius: 4 }]} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.routeLabel}>{t('drop').toUpperCase()}</Text>
                            <Text style={styles.routeName}>{item.userName}</Text>
                            <Text style={styles.routeAddr} numberOfLines={1}>{item.userAddress}</Text>
                        </View>
                    </View>
                </View>

                {/* ── Footer ── */}
                <View style={styles.cardFooter}>
                    <View style={styles.footerChips}>
                        <View style={styles.footerChip}>
                            <MapPin size={11} color="#64748b" strokeWidth={2} />
                            <Text style={styles.footerChipText}>{dist} {t('km')}</Text>
                        </View>
                        <View style={styles.footerChip}>
                            <Clock size={11} color="#64748b" strokeWidth={2} />
                            <Text style={styles.footerChipText}>{getTime(item)}</Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.acceptBtn, isProcessing && { opacity: 0.6 }]}
                        onPress={() => handleAccept(item)}
                        disabled={!!processingId}
                        activeOpacity={0.82}
                    >
                        {isProcessing
                            ? <ActivityIndicator color="#fff" size="small" />
                            : <>
                                <Zap size={14} color="#fff" fill="#fff" strokeWidth={0} />
                                <Text style={styles.acceptBtnText}>{t('accept').toUpperCase()}</Text>
                            </>
                        }
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={GREEN} />
                <Text style={styles.loadingText}>{t('finding_orders_near_you')}</Text>
            </View>
        );
    }

    return (
        <View style={styles.root}>
            {/* ── Header ── */}
            <View style={styles.header}>
                <View style={styles.headerArc} />
                <View style={styles.headerRow}>
                    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                        <ChevronLeft size={24} color="#fff" strokeWidth={2.5} />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>{t('available_orders')}</Text>
                        <Text style={styles.headerSub}>
                            {orders.length > 0 ? t('orders_waiting', { count: orders.length }) : t('all_caught_up')}
                        </Text>
                    </View>
                    {orders.length > 0 && (
                        <Animated.View style={[styles.countBadge, { transform: [{ scale: pulseAnim }] }]}>
                            <Text style={styles.countText}>{orders.length}</Text>
                        </Animated.View>
                    )}
                </View>
            </View>

            <FlatList
                data={orders}
                renderItem={renderCard}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={GREEN} />
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <View style={styles.emptyCircle}>
                            <View style={styles.emptyCircleInner}>
                                <Feather name="zap-off" size={36} color="#94a3b8" />
                            </View>
                        </View>
                        <Text style={styles.emptyTitle}>{t('no_orders_right_now')}</Text>
                        <Text style={styles.emptySub}>
                            {t('empty_orders_subtext')}
                        </Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6FA', gap: 12 },
    loadingText: { fontSize: 14, color: '#64748b', fontWeight: '600' },

    /* Header */
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 56 : 48,
        paddingHorizontal: 20,
        paddingBottom: 26,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.45,
        shadowRadius: 22,
        elevation: 16,
    },
    headerArc: {
        position: 'absolute', width: 220, height: 220, borderRadius: 110,
        backgroundColor: GREEN + '18', bottom: -60, right: -40,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    backBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
    headerSub: { fontSize: 12, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
    countBadge: {
        width: 34, height: 34, borderRadius: 17,
        backgroundColor: YELLOW,
        justifyContent: 'center', alignItems: 'center',
        shadowColor: YELLOW, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5, shadowRadius: 8, elevation: 5,
    },
    countText: { color: '#1c1917', fontWeight: '900', fontSize: 16 },

    list: { padding: 20, paddingBottom: 40 },

    /* Order Card */
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        marginBottom: 16,
        overflow: 'hidden',
        shadowColor: '#0D1B2A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    cardAccent: { height: 4, backgroundColor: GREEN },
    cardHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 18, paddingTop: 14, paddingBottom: 14,
    },
    orderTag: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: GREEN + '12', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    },
    orderTagText: { fontSize: 11, fontWeight: '900', color: GREEN, letterSpacing: 0.5 },
    earningPill: {
        flexDirection: 'row', alignItems: 'center', gap: 3,
        backgroundColor: '#16a34a', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
    },
    earningAmt: { color: '#fff', fontWeight: '900', fontSize: 16 },

    /* Route */
    route: { paddingHorizontal: 18, paddingBottom: 14 },
    routeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
    routeDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
    routeLabel: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 1 },
    routeName: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 1 },
    routeAddr: { fontSize: 12, color: '#64748b', fontWeight: '500' },
    dashedLine: {
        flexDirection: 'column', gap: 3,
        marginLeft: 5, paddingVertical: 5,
    },
    dash: { width: 2, height: 4, backgroundColor: '#e2e8f0', borderRadius: 1 },
    metaRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingBottom: 12, flexWrap: 'wrap' },
    metaChip: {
        backgroundColor: '#f8fafc',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
    },
    metaChipText: { fontSize: 11, fontWeight: '800', color: '#475569' },

    /* Footer */
    cardFooter: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        borderTopWidth: 1, borderTopColor: '#f1f5f9',
        paddingHorizontal: 18, paddingVertical: 14,
    },
    footerChips: { flexDirection: 'row', gap: 10 },
    footerChip: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        backgroundColor: '#f8fafc', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    },
    footerChipText: { fontSize: 12, color: '#64748b', fontWeight: '700' },
    acceptBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 7,
        backgroundColor: GREEN,
        paddingHorizontal: 22, paddingVertical: 12,
        borderRadius: 18,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.38, shadowRadius: 8, elevation: 5,
    },
    acceptBtnText: { color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },

    /* Empty */
    empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40 },
    emptyCircle: {
        width: 110, height: 110, borderRadius: 55,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center', alignItems: 'center', marginBottom: 24,
    },
    emptyCircleInner: {
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: '#e2e8f0',
        justifyContent: 'center', alignItems: 'center',
    },
    emptyTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a', marginBottom: 8 },
    emptySub: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20 },
});
