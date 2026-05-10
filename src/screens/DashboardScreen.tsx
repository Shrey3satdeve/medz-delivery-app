import React, { useEffect, useRef, useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Alert, Dimensions, Animated, Platform
} from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../services/LanguageContext';
import {
    Bike, IndianRupee, Clock, MapPin, Package,
    ChevronRight, Bell, Zap, Star, TrendingUp, ShieldCheck, Navigation, AlertTriangle, Wallet
} from 'lucide-react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import {
    subscribeToPendingOrders,
    acceptOrder,
    Order,
    subscribeToEarningsHistory,
    getDeliveryPayout,
} from '../services/OrderService';
import { IncomingOrderModal } from '../components/IncomingOrderModal';
import auth from '@react-native-firebase/auth';
import { PartnerProfile, subscribeToPartnerProfile, syncPartnerDutyState } from '../services/PartnerService';

const { width } = Dimensions.get('window');

type Nav = StackNavigationProp<RootStackParamList, 'Dashboard'>;

const formatSeen = (value?: any) => {
    if (!value) return 'just now';
    const date = value?.toDate ? value.toDate() : new Date(value);
    const diff = Date.now() - date.getTime();
    if (diff < 60000) return 'just now';
    const minutes = Math.round(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const getChecklist = (partner?: PartnerProfile | null) => [
    {
        label: 'Location sync',
        done: partner?.currentLocation ? true : false,
        detail: partner?.currentLocation ? 'Live location on' : 'Enable tracking',
    },
    {
        label: 'KYC verified',
        done: partner?.kycStatus === 'verified',
        detail: partner?.kycStatus === 'verified' ? 'Verified' : 'Pending review',
    },
    {
        label: 'Vehicle ready',
        done: Boolean(partner?.vehicleType && partner?.vehicleNumber),
        detail: partner?.vehicleType || 'Add vehicle details',
    },
    {
        label: 'Payout method',
        done: Boolean(partner?.upiId || (partner?.bankAccountNumber && partner?.bankIfsc)),
        detail: partner?.upiId || 'Add UPI / bank',
    },
];

export const DashboardScreen = () => {
    const navigation = useNavigation<Nav>();
    const { t } = useLanguage();
    const [isOnline, setIsOnline] = useState(false);
    const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [alertOrder, setAlertOrder] = useState<Order | null>(null);
    const [stats, setStats] = useState({ today: 0, week: 0, count: 0, dutyMinutes: 0 });
    const [partner, setPartner] = useState<PartnerProfile | null>(null);
    const currentUser = auth().currentUser;

    const pulse = useRef(new Animated.Value(1)).current;
    const toggleScale = useRef(new Animated.Value(1)).current;
    const lastOrderCount = useRef(0);

    useEffect(() => {
        if (!currentUser) return;
        const unsub = subscribeToPartnerProfile(currentUser.uid, profile => {
            setPartner(profile);
            setIsOnline(profile?.isOnline === true || profile?.dutyMode === 'available' || profile?.dutyMode === 'delivery');
        });
        return () => unsub();
    }, [currentUser]);

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1.08, duration: 900, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
            ])
        ).start();
    }, [pulse]);

    useEffect(() => {
        if (!currentUser) return;
        const unsub = subscribeToEarningsHistory(currentUser.uid, history => {
            const now = new Date();
            const sod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const sow = new Date(now);
            const dow = now.getDay();
            sow.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
            sow.setHours(0, 0, 0, 0);

            let todaySum = 0;
            let weekSum = 0;
            let count = 0;
            let dutyMins = 0;

            history.forEach(o => {
                if (o.status !== 'delivered') return;
                const fee = getDeliveryPayout(o);
                const deliveredAt = o.deliveredAt?.toDate ? o.deliveredAt.toDate() : (o.createdAt?.toDate ? o.createdAt.toDate() : new Date());
                count += 1;
                weekSum += fee;
                if (deliveredAt >= sod) todaySum += fee;
                if (o.deliveredAt?.toDate && (o as any).acceptedAt?.toDate) {
                    dutyMins += (o.deliveredAt.toDate().getTime() - (o as any).acceptedAt.toDate().getTime()) / 60000;
                }
            });

            setStats({ today: todaySum, week: weekSum, count, dutyMinutes: Math.round(dutyMins) });
        });
        return () => unsub();
    }, [currentUser]);

    useEffect(() => {
        if (!isOnline) {
            setPendingOrders([]);
            lastOrderCount.current = 0;
            return;
        }

        const unsub = subscribeToPendingOrders(orders => {
            setPendingOrders(orders);
            if (orders.length > lastOrderCount.current && orders.length > 0) {
                setAlertOrder(orders[0]);
                setModalVisible(true);
            }
            lastOrderCount.current = orders.length;
        });

        return () => unsub();
    }, [isOnline]);

    const animateToggle = (on: boolean) => {
        Animated.sequence([
            Animated.timing(toggleScale, { toValue: 0.95, duration: 120, useNativeDriver: true }),
            Animated.spring(toggleScale, { toValue: 1, friction: 5, tension: 180, useNativeDriver: true }),
        ]).start();
    };

    const handleToggle = async () => {
        if (!currentUser) return;
        const next = !isOnline;
        setIsOnline(next);
        animateToggle(next);

        try {
            await syncPartnerDutyState(currentUser.uid, {
                isOnline: next,
                dutyMode: next ? (partner?.activeOrderId ? 'delivery' : 'available') : 'offline',
                activeOrderId: partner?.activeOrderId ?? null,
                currentLocation: partner?.currentLocation ?? null,
                battery: partner?.battery ?? null,
            });
        } catch (error) {
            setIsOnline(!next);
            Alert.alert('Sync failed', 'Could not update duty status. Please try again.');
        }
    };

    const handleAcceptFromModal = async () => {
        if (!alertOrder || !currentUser) return;
        setModalVisible(false);
        const driverName = partner?.name || currentUser.displayName || 'Medz Driver';
        try {
            await acceptOrder(alertOrder.id, currentUser.uid, {
                name: driverName,
                phone: currentUser.phoneNumber || partner?.phone || '',
            });
            navigation.navigate('LiveOrder', { orderId: alertOrder.id });
        } catch {
            Alert.alert('Error', 'Order may have been taken.');
        }
    };

    const initial = (currentUser?.phoneNumber?.slice(-10) || 'D')[0].toUpperCase();
    const phone = currentUser?.phoneNumber?.slice(-10) || 'Partner';
    const activeMode = partner?.activeOrderId ? 'On delivery' : isOnline ? 'Ready for orders' : 'Offline';
    const readiness = getChecklist(partner);
    const demandScore = Math.min(100, pendingOrders.length * 18);
    const averagePayout = pendingOrders.length
        ? Math.round(pendingOrders.reduce((sum, order) => sum + getDeliveryPayout(order), 0) / pendingOrders.length)
        : 0;

    return (
        <View style={S.root}>
            <View style={S.header}>
                <View style={S.headerGlow} />
                <View style={S.headerTop}>
                    <TouchableOpacity style={S.avatarRow} onPress={() => navigation.navigate('Profile')}>
                        <View style={S.avatarRing}>
                            <View style={S.avatar}>
                                <Text style={S.avatarLetter}>{initial}</Text>
                            </View>
                            {isOnline && <View style={S.onlineDot} />}
                        </View>
                        <View>
                            <Text style={S.greet}>{t('hello')} {partner?.name?.split(' ')[0] || initial}</Text>
                            <Text style={S.phone}>{phone}</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={S.bellBtn}>
                        <Bell size={20} color="#fff" strokeWidth={2} />
                    </TouchableOpacity>
                </View>

                <View style={S.heroCopy}>
                    <Text style={S.heroLabel}>Rider command center</Text>
                    <Text style={S.heroTitle}>Earn with Medz. Move fast, stay in control.</Text>
                    <Text style={S.heroSub}>Flexible shifts, clear payout, and live order visibility in one place.</Text>
                </View>

                <Animated.View style={[S.toggleCard, { transform: [{ scale: toggleScale }] }]}>
                    <View style={S.toggleLeft}>
                        <View style={[S.statusDot, { backgroundColor: isOnline ? '#4ade80' : '#94a3b8' }]} />
                        <View>
                            <Text style={[S.statusLabel, { color: isOnline ? '#4ade80' : '#94a3b8' }]}>
                                {isOnline ? 'ON DUTY' : 'OFF DUTY'}
                            </Text>
                            <Text style={S.statusSub}>{activeMode} · last sync {formatSeen(partner?.lastSeen)}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={[S.pill, isOnline && S.pillOn]} onPress={handleToggle} activeOpacity={0.8}>
                        <Animated.View style={[S.pillThumb, isOnline && S.pillThumbOn]} />
                    </TouchableOpacity>
                </Animated.View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scroll}>
                <View style={S.activeCard}>
                    <View style={S.activeTopRow}>
                        <View style={S.activeIconWrap}>
                            <Wallet size={22} color="#78350f" strokeWidth={2.2} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={S.activeLabel}>Today payout</Text>
                            <Text style={S.activeValue}>₹{stats.today.toLocaleString()}</Text>
                            <Text style={S.activeSub}>Delivery fee only, not customer bill</Text>
                        </View>
                        <TouchableOpacity style={S.secondaryBtn} onPress={() => navigation.navigate('Earnings')}>
                            <Text style={S.secondaryBtnText}>Open wallet</Text>
                            <ChevronRight size={14} color={theme.colors.primary} />
                        </TouchableOpacity>
                    </View>

                    <View style={S.statRow}>
                        <View style={S.statChip}>
                            <Package size={12} color="#92400e" />
                            <Text style={S.statChipText}>{stats.count} deliveries</Text>
                        </View>
                        <View style={S.statChip}>
                            <Clock size={12} color="#92400e" />
                            <Text style={S.statChipText}>{stats.dutyMinutes > 0 ? `${Math.floor(stats.dutyMinutes / 60)}h ${stats.dutyMinutes % 60}m` : '0h 0m'}</Text>
                        </View>
                        <View style={S.statChip}>
                            <TrendingUp size={12} color="#92400e" />
                            <Text style={S.statChipText}>{averagePayout ? `₹${averagePayout} avg payout` : 'No orders yet'}</Text>
                        </View>
                    </View>
                </View>

                <Text style={S.sectionTitle}>Readiness check</Text>
                <View style={S.checklistCard}>
                    {readiness.map((item, idx) => (
                        <View key={item.label}>
                            <View style={S.checkItem}>
                                <View style={[S.checkDot, item.done ? S.checkDotOn : S.checkDotOff]}>
                                    {item.done ? <ShieldCheck size={12} color="#fff" strokeWidth={2.5} /> : <AlertTriangle size={12} color="#94a3b8" strokeWidth={2.5} />}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={S.checkLabel}>{item.label}</Text>
                                    <Text style={S.checkDetail}>{item.detail}</Text>
                                </View>
                                <Text style={[S.checkState, item.done && S.checkStateOn]}>{item.done ? 'Ready' : 'Fix'}</Text>
                            </View>
                            {idx < readiness.length - 1 && <View style={S.divider} />}
                        </View>
                    ))}
                </View>

                <Text style={S.sectionTitle}>Demand zone</Text>
                <View style={S.zoneCard}>
                    <View style={S.zoneTop}>
                        <View style={S.zoneIcon}>
                            <MapPin size={18} color={theme.colors.primary} strokeWidth={2.4} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={S.zoneTitle}>{partner?.zone || 'Nearby high-demand zone'}</Text>
                            <Text style={S.zoneSub}>{partner?.city || 'Use your current city / shift area'} · {pendingOrders.length} live requests</Text>
                        </View>
                        <View style={S.heatBadge}>
                            <Text style={S.heatBadgeText}>{pendingOrders.length > 0 ? `${demandScore}%` : '--'}</Text>
                        </View>
                    </View>

                    <View style={S.zoneMetrics}>
                        <View style={S.zoneMetric}>
                            <Text style={S.zoneMetricValue}>{pendingOrders.length}</Text>
                            <Text style={S.zoneMetricLabel}>Requests</Text>
                        </View>
                        <View style={S.zoneMetricDivider} />
                        <View style={S.zoneMetric}>
                            <Text style={S.zoneMetricValue}>₹{averagePayout || 40}</Text>
                            <Text style={S.zoneMetricLabel}>Avg payout</Text>
                        </View>
                        <View style={S.zoneMetricDivider} />
                        <View style={S.zoneMetric}>
                            <Text style={S.zoneMetricValue}>{partner?.shiftPreference || 'Flexible'}</Text>
                            <Text style={S.zoneMetricLabel}>Shift</Text>
                        </View>
                    </View>
                </View>

                <Text style={S.sectionTitle}>{isOnline ? 'Incoming orders' : 'Go online to start receiving orders'}</Text>
                {isOnline ? (
                    pendingOrders.length > 0 ? (
                        <TouchableOpacity
                            style={S.ordersCard}
                            onPress={() => navigation.navigate('AvailableOrders')}
                            activeOpacity={0.88}
                        >
                            <View style={S.pingWrap}>
                                <Animated.View style={[S.pingOuter, { opacity: pulse }]} />
                                <View style={S.pingInner}>
                                    <MapPin size={22} color={theme.colors.primary} strokeWidth={2.5} />
                                </View>
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={S.ordersTitle}>{pendingOrders.length} orders available</Text>
                                <Text style={S.ordersSub}>Tap to compare payout, pickup distance, and item count.</Text>
                            </View>
                            <View style={S.orderBadge}>
                                <Text style={S.orderBadgeText}>{pendingOrders.length}</Text>
                            </View>
                        </TouchableOpacity>
                    ) : (
                        <View style={S.emptyStateCard}>
                            <Bike size={32} color={theme.colors.primary} />
                            <Text style={S.emptyStateTitle}>Scanning for orders</Text>
                            <Text style={S.emptyStateSub}>Stay near busy zones to catch the next request faster.</Text>
                        </View>
                    )
                ) : (
                    <View style={S.offlineCard}>
                        <View style={S.offlineLeft}>
                            <Zap size={18} color={theme.colors.secondary} fill={theme.colors.secondary} />
                            <View style={{ flex: 1 }}>
                                <Text style={S.offlineTitle}>Go online to start earning</Text>
                                <Text style={S.offlineSub}>Duty state now syncs to backend so your status stays consistent across screens.</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={S.goOnlineBtn} onPress={handleToggle} activeOpacity={0.85}>
                            <Text style={S.goOnlineBtnText}>Go online</Text>
                            <ChevronRight size={18} color="#fff" />
                        </TouchableOpacity>
                    </View>
                )}

                {partner?.activeOrderId && (
                    <TouchableOpacity style={S.activeOrderCard} onPress={() => navigation.navigate('LiveOrder', { orderId: partner.activeOrderId as string })}>
                        <View style={S.activeOrderIcon}>
                            <Navigation size={18} color="#fff" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={S.activeOrderLabel}>Active order</Text>
                            <Text style={S.activeOrderValue}>#{String(partner.activeOrderId).slice(-6).toUpperCase()}</Text>
                        </View>
                        <ChevronRight size={18} color={theme.colors.primary} />
                    </TouchableOpacity>
                )}

                <View style={S.tipCard}>
                    <Zap size={16} color={theme.colors.secondary} fill={theme.colors.secondary} />
                    <Text style={S.tipText}>
                        Accept fast, stay synced, and keep your profile complete to build rider trust and smoother payouts.
                    </Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            <IncomingOrderModal
                visible={modalVisible}
                order={alertOrder}
                onAccept={handleAcceptFromModal}
                onDecline={() => setModalVisible(false)}
            />
        </View>
    );
};

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 48 : 36,
        paddingHorizontal: 20,
        paddingBottom: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.5,
        shadowRadius: 22,
        elevation: 18,
    },
    headerGlow: {
        position: 'absolute',
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: GREEN + '18',
        bottom: -80,
        right: -60,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
    },
    avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatarRing: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: GREEN + '60',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: GREEN,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarLetter: { color: '#fff', fontSize: 20, fontWeight: '900' },
    onlineDot: {
        position: 'absolute',
        bottom: 1,
        right: 1,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#4ade80',
        borderWidth: 2,
        borderColor: DARK,
    },
    greet: { fontSize: 13, color: '#94a3b8', fontWeight: '600', marginBottom: 1 },
    phone: { fontSize: 16, color: '#fff', fontWeight: '800' },
    bellBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.14)',
    },
    heroCopy: { marginBottom: 18 },
    heroLabel: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1.5, marginBottom: 8 },
    heroTitle: { fontSize: 20, lineHeight: 28, fontWeight: '900', color: '#fff', marginBottom: 6 },
    heroSub: { fontSize: 13, color: '#cbd5e1', lineHeight: 19 },
    toggleCard: {
        backgroundColor: '#1a2942',
        borderRadius: 20,
        paddingVertical: 14,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    statusDot: { width: 12, height: 12, borderRadius: 6 },
    statusLabel: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
    statusSub: { fontSize: 11, color: '#64748b', fontWeight: '600', marginTop: 1 },
    pill: {
        width: 52,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#334155',
        justifyContent: 'center',
        paddingHorizontal: 3,
    },
    pillOn: { backgroundColor: GREEN },
    pillThumb: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
        alignSelf: 'flex-start',
    },
    pillThumbOn: { alignSelf: 'flex-end' },
    scroll: { padding: 20, paddingTop: 24 },
    activeCard: {
        backgroundColor: YELLOW,
        borderRadius: 28,
        padding: 20,
        marginBottom: 18,
        shadowColor: '#b45309',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 10,
    },
    activeTopRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
    activeIconWrap: {
        width: 52,
        height: 52,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeLabel: { fontSize: 11, fontWeight: '900', color: '#78350f', letterSpacing: 1.2, marginBottom: 4 },
    activeValue: { fontSize: 34, fontWeight: '900', color: '#1c1917', lineHeight: 36 },
    activeSub: { fontSize: 12, color: '#78350f', fontWeight: '600', marginTop: 4 },
    secondaryBtn: {
        backgroundColor: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    secondaryBtnText: { fontSize: 12, fontWeight: '900', color: GREEN },
    statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(0,0,0,0.08)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 18,
    },
    statChipText: { fontSize: 11, fontWeight: '800', color: '#78350f' },
    sectionTitle: { fontSize: 17, fontWeight: '900', color: '#1e293b', marginBottom: 12 },
    checklistCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 12,
        marginBottom: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    checkItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 4 },
    checkDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
    },
    checkDotOn: { backgroundColor: GREEN, borderColor: GREEN },
    checkDotOff: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0' },
    checkLabel: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
    checkDetail: { fontSize: 11, color: '#64748b', fontWeight: '600', marginTop: 2 },
    checkState: { fontSize: 11, fontWeight: '900', color: '#94a3b8' },
    checkStateOn: { color: GREEN },
    divider: { height: 1, backgroundColor: '#f1f5f9', marginLeft: 40 },
    zoneCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 16,
        marginBottom: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    zoneTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    zoneIcon: {
        width: 46,
        height: 46,
        borderRadius: 16,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    zoneTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 2 },
    zoneSub: { fontSize: 12, color: '#64748b', fontWeight: '600' },
    heatBadge: {
        backgroundColor: GREEN,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
    },
    heatBadgeText: { color: '#fff', fontWeight: '900', fontSize: 12 },
    zoneMetrics: { flexDirection: 'row', alignItems: 'center' },
    zoneMetric: { flex: 1, alignItems: 'center' },
    zoneMetricValue: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
    zoneMetricLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '700', marginTop: 2 },
    zoneMetricDivider: { width: 1, height: 28, backgroundColor: '#e2e8f0' },
    ordersCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: GREEN + '30',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
        elevation: 5,
    },
    pingWrap: { width: 56, height: 56, justifyContent: 'center', alignItems: 'center' },
    pingOuter: {
        position: 'absolute',
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: GREEN + '22',
    },
    pingInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: GREEN + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    ordersTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 3 },
    ordersSub: { fontSize: 12, color: '#64748b', fontWeight: '500' },
    orderBadge: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: GREEN,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
        elevation: 4,
    },
    orderBadgeText: { color: '#fff', fontWeight: '900', fontSize: 14 },
    emptyStateCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        alignItems: 'center',
        padding: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    emptyStateTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginTop: 10, marginBottom: 4 },
    emptyStateSub: { fontSize: 12, color: '#64748b', textAlign: 'center', lineHeight: 18 },
    offlineCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 18,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    offlineLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
    offlineTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 4 },
    offlineSub: { fontSize: 12, color: '#64748b', lineHeight: 18, fontWeight: '500' },
    goOnlineBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: GREEN,
        borderRadius: 18,
        paddingVertical: 14,
    },
    goOnlineBtnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
    activeOrderCard: {
        backgroundColor: '#fff',
        borderRadius: 22,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#dbeafe',
    },
    activeOrderIcon: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: '#2563eb',
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeOrderLabel: { fontSize: 11, color: '#64748b', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
    activeOrderValue: { fontSize: 15, color: '#0f172a', fontWeight: '900', marginTop: 2 },
    tipCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        backgroundColor: YELLOW + '25',
        padding: 14,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: YELLOW + '60',
    },
    tipText: { flex: 1, fontSize: 12, color: '#78350f', fontWeight: '600', lineHeight: 18 },
});
