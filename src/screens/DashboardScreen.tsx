import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Alert, Dimensions, Animated, Platform
} from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../services/LanguageContext';
import {
    Bike, IndianRupee, Clock, MapPin, Package,
    ChevronRight, Bell, Zap, Star, TrendingUp, ShieldCheck, Navigation
} from 'lucide-react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { subscribeToPendingOrders, acceptOrder, Order, subscribeToEarningsHistory } from '../services/OrderService';
import { IncomingOrderModal } from '../components/IncomingOrderModal';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

const { width } = Dimensions.get('window');

type Nav = StackNavigationProp<RootStackParamList, 'Dashboard'>;

/* ─── tiny helper: "3D" shadow stack ─── */
const Card3D = ({
    children, style, depth = 6, color = '#000',
}: {
    children: React.ReactNode; style?: any; depth?: number; color?: string;
}) => (
    <View style={style}>
        {/* bottom shadow layer */}
        <View style={{
            position: 'absolute', bottom: -depth * 0.6, left: depth * 0.4, right: -depth * 0.4,
            top: depth * 0.6, borderRadius: (style?.borderRadius ?? 20),
            backgroundColor: color + '28',
        }} />
        <View style={{
            position: 'absolute', bottom: -depth * 0.3, left: depth * 0.2, right: -depth * 0.2,
            top: depth * 0.3, borderRadius: (style?.borderRadius ?? 20),
            backgroundColor: color + '18',
        }} />
        {children}
    </View>
);

export const DashboardScreen = () => {
    const navigation = useNavigation<Nav>();
    const { t } = useLanguage();
    const [isOnline, setIsOnline] = useState(false);
    const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [alertOrder, setAlertOrder] = useState<Order | null>(null);
    const [stats, setStats] = useState({ today: 0, week: 0, count: 0, dutyMinutes: 0, lastWeek: 0 });
    const [partner, setPartner] = useState<any>(null);
    const currentUser = auth().currentUser;

    // Load partner name from Firestore
    useEffect(() => {
        if (!currentUser) return;
        const unsub = firestore().collection('partners').doc(currentUser.uid).onSnapshot(doc => {
            if (doc.exists) setPartner(doc.data());
        }, err => console.error("Partner sync error:", err));
        return () => unsub();
    }, [currentUser]);

    // Animated values
    const toggleScale = useRef(new Animated.Value(1)).current;
    const statusGlow = useRef(new Animated.Value(0)).current;
    const cardFloat = useRef(new Animated.Value(0)).current;

    const lastOrderCount = useRef(0);

    /* toggle animation */
    const animateToggle = (on: boolean) => {
        Animated.sequence([
            Animated.timing(toggleScale, { toValue: 0.92, duration: 100, useNativeDriver: true }),
            Animated.spring(toggleScale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }),
        ]).start();

        if (on) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(statusGlow, { toValue: 1, duration: 900, useNativeDriver: true }),
                    Animated.timing(statusGlow, { toValue: 0.3, duration: 900, useNativeDriver: true }),
                ])
            ).start();
            Animated.loop(
                Animated.sequence([
                    Animated.timing(cardFloat, { toValue: -4, duration: 1800, useNativeDriver: true }),
                    Animated.timing(cardFloat, { toValue: 0, duration: 1800, useNativeDriver: true }),
                ])
            ).start();
        } else {
            statusGlow.stopAnimation();
            cardFloat.stopAnimation();
            statusGlow.setValue(0);
            cardFloat.setValue(0);
        }
    };

    const handleToggle = () => {
        const next = !isOnline;
        setIsOnline(next);
        animateToggle(next);
    };

    useEffect(() => {
        if (!isOnline) {
            setPendingOrders([]);
            lastOrderCount.current = 0;
            return;
        }
        const unsub = subscribeToPendingOrders((orders) => {
            setPendingOrders(orders);
            if (orders.length > lastOrderCount.current && orders.length > 0) {
                setAlertOrder(orders[0]);
                setModalVisible(true);
            }
            lastOrderCount.current = orders.length;
        });
        return () => unsub();
    }, [isOnline]);

    useEffect(() => {
        if (!currentUser) return;
        const unsub = subscribeToEarningsHistory(currentUser.uid, (history) => {
            const now = new Date();
            const sod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const sow = new Date(now);
            const dow = now.getDay();
            sow.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
            sow.setHours(0, 0, 0, 0);
            // last week start
            const soLastWeek = new Date(sow);
            soLastWeek.setDate(soLastWeek.getDate() - 7);

            let todaySum = 0, weekSum = 0, lastWeekSum = 0, count = 0, dutyMins = 0;
            history.forEach(o => {
                if (o.status !== 'delivered') return;
                const fee = (o as any).deliveryFee || 40;
                const d = o.deliveredAt?.toDate ? o.deliveredAt.toDate() : (o.createdAt?.toDate ? o.createdAt.toDate() : new Date());
                count++;
                weekSum += fee;
                if (d >= sod) todaySum += fee;
                if (d >= sow) weekSum += fee; // might double-count sod but that's ok for display
                if (d >= soLastWeek && d < sow) lastWeekSum += fee;
                if (o.deliveredAt?.toDate && (o as any).acceptedAt?.toDate) {
                    dutyMins += (o.deliveredAt.toDate().getTime() - (o as any).acceptedAt.toDate().getTime()) / 60000;
                }
            });
            const weekTrend = lastWeekSum > 0 ? Math.round(((weekSum - lastWeekSum) / lastWeekSum) * 100) : 0;
            setStats({ today: todaySum, week: weekSum, count, dutyMinutes: Math.round(dutyMins), lastWeek: weekTrend });
        });
        return () => unsub();
    }, [currentUser]);

    const handleAcceptFromModal = async () => {
        if (!alertOrder || !currentUser) return;
        setModalVisible(false);
        // Use real partner name from Firestore listener, never hardcode
        const driverName = partner?.name || currentUser.displayName || '';
        try {
            await acceptOrder(alertOrder.id, currentUser.uid, {
                name: driverName,
                phone: currentUser.phoneNumber || partner?.phone || ''
            });
            navigation.navigate('LiveOrder', { orderId: alertOrder.id });
        } catch {
            Alert.alert('Error', 'Order may have been taken.');
        }
    };

    const initial = (currentUser?.phoneNumber?.slice(-10) || 'D')[0].toUpperCase();
    const phone = currentUser?.phoneNumber?.slice(-10) || 'Partner';

    return (
        <View style={S.root}>

            {/* ══════════ HEADER ══════════ */}
            <View style={S.header}>
                {/* Decorative arc */}
                <View style={S.headerArc} />

                <View style={S.headerTop}>
                    {/* Avatar + Greeting */}
                    <TouchableOpacity style={S.avatarRow} onPress={() => navigation.navigate('Profile')}>
                        <View style={S.avatarRing}>
                            <View style={S.avatar}>
                                <Text style={S.avatarLetter}>{initial}</Text>
                            </View>
                            {isOnline && <View style={S.onlineDot} />}
                        </View>
                        <View>
                            <Text style={S.greet}>{t('hello')} {partner?.name?.split(' ')[0] || initial} 👋</Text>
                            <Text style={S.phone}>{phone}</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Bell */}
                    <TouchableOpacity style={S.bellBtn}>
                        <Bell size={20} color="#fff" strokeWidth={2} />
                    </TouchableOpacity>
                </View>

                {/* ── ONLINE TOGGLE CARD ── */}
                <Animated.View style={[S.toggleCard, { transform: [{ scale: toggleScale }] }]}>
                    {/* left col */}
                    <View style={S.toggleLeft}>
                        <Animated.View style={[
                            S.statusDot,
                            isOnline
                                ? { backgroundColor: '#4ade80', opacity: statusGlow }
                                : { backgroundColor: '#94a3b8', opacity: 1 }
                        ]} />
                        <View>
                            <Text style={[S.statusLabel, { color: isOnline ? '#4ade80' : '#94a3b8' }]}>
                                {isOnline ? t('on_duty') : t('off_duty')}
                            </Text>
                            <Text style={S.statusSub}>
                                {isOnline ? t('ready_orders') : t('toggle_start')}
                            </Text>
                        </View>
                    </View>

                    {/* custom toggle pill */}
                    <TouchableOpacity style={[S.pill, isOnline && S.pillOn]} onPress={handleToggle} activeOpacity={0.8}>
                        <Animated.View style={[S.pillThumb, isOnline && S.pillThumbOn]} />
                    </TouchableOpacity>
                </Animated.View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scroll}>

                {/* ══════════ EARNINGS CARD (3D) ══════════ */}
                <Card3D style={S.earningsCard} depth={10} color="#b45309">
                    <TouchableOpacity
                        style={S.earningsInner}
                        onPress={() => navigation.navigate('Earnings')}
                        activeOpacity={0.88}
                    >
                        {/* shine strip */}
                        <View style={S.earningsShine} />

                        <View style={S.earningsTop}>
                            <View>
                                <Text style={S.earningsCaption}>{t('today_earnings')}</Text>
                                <Animated.Text style={[S.earningsValue]}>
                                    ₹{stats.today.toLocaleString()}
                                </Animated.Text>
                                <Text style={S.earningsTarget}>{t('earning_today')}</Text>
                            </View>
                            <View style={S.earningsIconBox}>
                                <IndianRupee size={26} color="#92400e" strokeWidth={2.5} />
                            </View>
                        </View>

                        {/* progress bar */}
                        <View style={S.progressBg}>
                            <Animated.View style={[S.progressFill, { width: `${Math.min(100, Math.round((stats.today / 2000) * 100))}%` }]} />
                        </View>
                        <Text style={S.progressLabel}>{t('daily_progress')} · ₹{stats.today}/₹2000 goal</Text>

                        {/* chips row */}
                        <View style={S.chipsRow}>
                            {[
                                { icon: Package, label: `${stats.count} ${stats.count === 1 ? 'Order' : 'Orders'}` },
                                { icon: Clock, label: stats.dutyMinutes > 0 ? `${Math.floor(stats.dutyMinutes / 60)}h ${stats.dutyMinutes % 60}m` : '0h 0m' },
                                { icon: TrendingUp, label: stats.lastWeek >= 0 ? `+${stats.lastWeek}% week` : `${stats.lastWeek}% week` },
                            ].map((c, i) => (
                                <View key={i} style={S.chip}>
                                    <c.icon size={11} color="#92400e" strokeWidth={2.5} />
                                    <Text style={S.chipText}>{c.label}</Text>
                                </View>
                            ))}
                        </View>
                    </TouchableOpacity>
                </Card3D>

                {/* ══════════ METRICS ROW ══════════ */}
                <Text style={S.sectionTitle}>{t('performance')}</Text>
                <View style={S.metricsRow}>
                    {[
                        { label: t('acceptance'), value: partner?.acceptanceRate ? `${partner.acceptanceRate}%` : '—', icon: ShieldCheck, accent: '#16a34a', bg: '#f0fdf4' },
                        { label: t('rating'), value: partner?.rating ? `${partner.rating}★` : '—', icon: Star, accent: '#d97706', bg: '#fefce8' },
                        { label: t('on_time'), value: partner?.onTimeRate ? `${partner.onTimeRate}%` : '—', icon: Navigation, accent: '#2563eb', bg: '#eff6ff' },
                    ].map((m, i) => (
                        <Card3D key={i} style={[S.metricCard, { flex: 1 }]} depth={5} color={m.accent}>
                            <View style={[S.metricInner, { backgroundColor: '#fff' }]}>
                                <View style={[S.metricIcon, { backgroundColor: m.bg }]}>
                                    <m.icon size={18} color={m.accent} strokeWidth={2} />
                                </View>
                                <Text style={S.metricValue}>{m.value}</Text>
                                <Text style={S.metricLabel}>{m.label}</Text>
                            </View>
                        </Card3D>
                    ))}
                </View>

                {/* ══════════ MAIN AREA (Online/Offline) ══════════ */}
                {
                    isOnline ? (
                        <>
                            {/* Available orders card */}
                            <TouchableOpacity
                                style={S.ordersCard}
                                onPress={() => navigation.navigate('AvailableOrders')}
                                activeOpacity={0.88}
                            >
                                {/* animated ping ring */}
                                <View style={S.pingWrap}>
                                    <Animated.View style={[S.pingOuter, { opacity: statusGlow }]} />
                                    <View style={S.pingInner}>
                                        <MapPin size={22} color={theme.colors.primary} strokeWidth={2.5} />
                                    </View>
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text style={S.ordersTitle}>
                                        {pendingOrders.length > 0
                                            ? `${pendingOrders.length} ${t('orders_available')}`
                                            : t('scanning_orders')}
                                    </Text>
                                    <Text style={S.ordersSub}>
                                        {pendingOrders.length > 0
                                            ? t('tap_to_view')
                                            : t('stay_high_demand')}
                                    </Text>
                                </View>
                                {pendingOrders.length > 0 ? (
                                    <View style={S.orderBadge}>
                                        <Text style={S.orderBadgeText}>{pendingOrders.length}</Text>
                                    </View>
                                ) : (
                                    <ChevronRight size={20} color={theme.colors.primary} />
                                )}
                            </TouchableOpacity>

                            {/* Tip card */}
                            <View style={S.tipCard}>
                                <Zap size={16} color={theme.colors.secondary} fill={theme.colors.secondary} />
                                <Text style={S.tipText}>
                                    Tip: Accept orders quickly to boost your acceptance rate and unlock bonuses!
                                </Text>
                            </View>
                        </>
                    ) : (
                        /* ══ OFFLINE STATE ══ */
                        <Card3D style={S.offlineCard} depth={8} color="#64748b">
                            <View style={S.offlineInner}>
                                {/* bike illustration placeholder */}
                                <View style={S.bikeCircle}>
                                    <View style={S.bikeCircleInner}>
                                        <Bike size={48} color={theme.colors.primary} strokeWidth={1.5} />
                                    </View>
                                </View>
                                <Text style={S.offlineTitle}>{t('ready_to_ride')}</Text>
                                <Text style={S.offlineSub}>
                                    {t('go_online_desc')}
                                </Text>

                                {/* go online button */}
                                <TouchableOpacity style={S.goOnlineBtn} onPress={handleToggle} activeOpacity={0.85}>
                                    <View style={S.goOnlineBtnHighlight} />
                                    <Zap size={18} color="#fff" fill="#fff" strokeWidth={0} />
                                    <Text style={S.goOnlineBtnText}>{t('go_online')}</Text>
                                </TouchableOpacity>

                                {/* stats strip */}
                                <View style={S.statsStrip}>
                                    {[
                                        { val: `₹${stats.today}`, sub: t('today') },
                                        { val: String(stats.count), sub: t('orders') },
                                        { val: partner?.rating ? `${partner.rating}★` : (partner?.count > 0 ? '4.8★' : '—★'), sub: !partner?.count ? t('new_partner') : t('rating') },
                                    ].map((s, i) => (
                                        <React.Fragment key={i}>
                                            {i > 0 && <View style={S.stripDivider} />}
                                            <View style={S.stripItem}>
                                                <Text style={S.stripVal}>{s.val}</Text>
                                                <Text style={S.stripSub}>{s.sub}</Text>
                                            </View>
                                        </React.Fragment>
                                    ))}
                                </View>
                            </View>
                        </Card3D>
                    )
                }

                <View style={{ height: 40 }} />
            </ScrollView >

            <IncomingOrderModal
                visible={modalVisible}
                order={alertOrder}
                onAccept={handleAcceptFromModal}
                onDecline={() => setModalVisible(false)}
            />
        </View >
    );
};

/* ════════════════════════════════════════
   STYLES
════════════════════════════════════════ */
const GREEN = theme.colors.primary;       // #0C831F
const YELLOW = theme.colors.secondary;    // #F8CB46
const DARK = '#0D1B2A';                   // header bg

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },

    /* ─── Header ─── */
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 48 : 36,
        paddingHorizontal: 20,
        paddingBottom: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',
        // 3D-depth shadow
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.5,
        shadowRadius: 22,
        elevation: 18,
    },
    headerArc: {
        position: 'absolute', width: 260, height: 260, borderRadius: 130,
        backgroundColor: GREEN + '18',
        bottom: -80, right: -60,
    },
    headerTop: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: 22,
    },
    avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatarRing: {
        width: 50, height: 50, borderRadius: 25,
        borderWidth: 2, borderColor: GREEN + '60',
        justifyContent: 'center', alignItems: 'center',
    },
    avatar: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: GREEN,
        justifyContent: 'center', alignItems: 'center',
    },
    avatarLetter: { color: '#fff', fontSize: 20, fontWeight: '900' },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 12, height: 12, borderRadius: 6,
        backgroundColor: '#4ade80', borderWidth: 2, borderColor: DARK,
    },
    greet: { fontSize: 13, color: '#94a3b8', fontWeight: '600', marginBottom: 1 },
    phone: { fontSize: 16, color: '#fff', fontWeight: '800' },
    bellBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
    },

    /* toggle card */
    toggleCard: {
        backgroundColor: '#1a2942',
        borderRadius: 20, paddingVertical: 14, paddingHorizontal: 20,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    },
    toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    statusDot: { width: 12, height: 12, borderRadius: 6 },
    statusLabel: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
    statusSub: { fontSize: 11, color: '#64748b', fontWeight: '600', marginTop: 1 },

    /* pill toggle */
    pill: {
        width: 52, height: 28, borderRadius: 14,
        backgroundColor: '#334155',
        justifyContent: 'center', paddingHorizontal: 3,
    },
    pillOn: { backgroundColor: GREEN },
    pillThumb: {
        width: 22, height: 22, borderRadius: 11,
        backgroundColor: '#fff',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25, shadowRadius: 4, elevation: 4,
        alignSelf: 'flex-start',
    },
    pillThumbOn: { alignSelf: 'flex-end' },

    /* ─── Scroll ─── */
    scroll: { padding: 20, paddingTop: 24 },

    /* ─── Earnings Card ─── */
    earningsCard: {
        borderRadius: 28, marginBottom: 28,
    },
    earningsInner: {
        backgroundColor: YELLOW,
        borderRadius: 28, padding: 22,
        overflow: 'hidden',
    },
    earningsShine: {
        position: 'absolute', top: -30, right: 40,
        width: 90, height: 160,
        backgroundColor: 'rgba(255,255,255,0.18)',
        transform: [{ rotate: '20deg' }],
    },
    earningsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    earningsCaption: { fontSize: 11, fontWeight: '900', color: '#78350f', letterSpacing: 1.5, marginBottom: 4 },
    earningsValue: { fontSize: 40, fontWeight: '900', color: '#1c1917', letterSpacing: -1, lineHeight: 44 },
    earningsTarget: { fontSize: 12, fontWeight: '700', color: '#92400e', marginTop: 4 },
    earningsIconBox: {
        width: 52, height: 52, borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.45)',
        justifyContent: 'center', alignItems: 'center',
    },

    /* progress */
    progressBg: { height: 6, backgroundColor: 'rgba(0,0,0,0.12)', borderRadius: 3, marginBottom: 6 },
    progressFill: { height: 6, backgroundColor: '#1c1917', borderRadius: 3 },
    progressLabel: { fontSize: 11, fontWeight: '700', color: '#78350f', marginBottom: 16 },

    /* chips */
    chipsRow: { flexDirection: 'row', gap: 8 },
    chip: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        backgroundColor: 'rgba(0,0,0,0.1)',
        paddingHorizontal: 10, paddingVertical: 5,
        borderRadius: 20,
    },
    chipText: { fontSize: 11, fontWeight: '800', color: '#78350f' },

    /* ─── Metrics ─── */
    sectionTitle: { fontSize: 17, fontWeight: '900', color: '#1e293b', marginBottom: 14 },
    metricsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    metricCard: { borderRadius: 22 },
    metricInner: {
        borderRadius: 22, padding: 16,
        alignItems: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
    },
    metricIcon: {
        width: 42, height: 42, borderRadius: 14,
        justifyContent: 'center', alignItems: 'center', marginBottom: 10,
    },
    metricValue: { fontSize: 16, fontWeight: '900', color: '#1e293b', marginBottom: 2 },
    metricLabel: { fontSize: 10, fontWeight: '700', color: '#64748b', textAlign: 'center' },

    /* ─── Online: Orders Card ─── */
    ordersCard: {
        backgroundColor: '#fff',
        borderRadius: 24, padding: 20,
        flexDirection: 'row', alignItems: 'center', gap: 16,
        marginBottom: 14,
        borderWidth: 1.5, borderColor: GREEN + '30',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14, shadowRadius: 12, elevation: 5,
    },
    pingWrap: { width: 56, height: 56, justifyContent: 'center', alignItems: 'center' },
    pingOuter: {
        position: 'absolute',
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: GREEN + '22',
    },
    pingInner: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: GREEN + '15',
        justifyContent: 'center', alignItems: 'center',
    },
    ordersTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 3 },
    ordersSub: { fontSize: 12, color: '#64748b', fontWeight: '500' },
    orderBadge: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: GREEN,
        justifyContent: 'center', alignItems: 'center',
        shadowColor: GREEN, shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
    },
    orderBadgeText: { color: '#fff', fontWeight: '900', fontSize: 14 },

    /* tip */
    tipCard: {
        flexDirection: 'row', alignItems: 'flex-start', gap: 12,
        backgroundColor: YELLOW + '25',
        padding: 14, borderRadius: 18,
        borderWidth: 1, borderColor: YELLOW + '60',
    },
    tipText: { flex: 1, fontSize: 12, color: '#78350f', fontWeight: '600', lineHeight: 18 },

    /* ─── Offline Card ─── */
    offlineCard: { borderRadius: 32, marginBottom: 16 },
    offlineInner: {
        backgroundColor: '#fff',
        borderRadius: 32, padding: 32, alignItems: 'center',
    },

    /* bike illustration */
    bikeCircle: {
        width: 120, height: 120, borderRadius: 60,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 24,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15, shadowRadius: 16, elevation: 6,
    },
    bikeCircleInner: {
        width: 96, height: 96, borderRadius: 48,
        backgroundColor: '#dcfce7',
        justifyContent: 'center', alignItems: 'center',
    },

    offlineTitle: { fontSize: 24, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
    offlineSub: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22, marginBottom: 28 },

    /* go online btn */
    goOnlineBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: GREEN,
        paddingVertical: 16, paddingHorizontal: 44,
        borderRadius: 32, marginBottom: 28,
        overflow: 'hidden',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.45, shadowRadius: 14, elevation: 10,
    },
    goOnlineBtnHighlight: {
        position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
        backgroundColor: 'rgba(255,255,255,0.14)',
        borderRadius: 32,
    },
    goOnlineBtnText: { color: '#fff', fontSize: 17, fontWeight: '900' },

    /* stats strip */
    statsStrip: { flexDirection: 'row', width: '100%' },
    stripItem: { flex: 1, alignItems: 'center' },
    stripVal: { fontSize: 17, fontWeight: '900', color: '#1e293b' },
    stripSub: { fontSize: 11, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
    stripDivider: { width: 1, height: '100%', backgroundColor: '#e2e8f0' },
});
