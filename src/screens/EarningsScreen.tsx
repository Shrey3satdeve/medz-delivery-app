import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    RefreshControl, TouchableOpacity, Dimensions, Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '../theme';
import { Order, subscribeToEarningsHistory, getDeliveryPayout } from '../services/OrderService';
import { useNavigation } from '@react-navigation/native';
import auth from '@react-native-firebase/auth';
import {
    ChevronLeft, IndianRupee, Package, Clock,
    TrendingUp, Zap, ShieldCheck, ArrowRight, Wallet
} from 'lucide-react-native';
import { useLanguage } from '../services/LanguageContext';
import { subscribeToWallet, subscribeToTransactions, Wallet as RiderWallet, Transaction } from '../services/WalletService';

const { width } = Dimensions.get('window');
const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const TODAY_IDX = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

export const EarningsScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const currentUser = auth().currentUser;
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState({ today: 0, week: 0, total: 0, count: 0 });
    const [barHeights, setBarHeights] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
    const [dutyMinutes, setDutyMinutes] = useState(0);
    const [wallet, setWallet] = useState<RiderWallet | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);

    useEffect(() => {
        if (!currentUser) return;
        const unsub = subscribeToEarningsHistory(currentUser.uid, history => {
            setOrders(history);
            const now = new Date();
            const sod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const sow = new Date(now);
            const dow = now.getDay();
            sow.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
            sow.setHours(0, 0, 0, 0);

            let todaySum = 0;
            let weekSum = 0;
            let totalSum = 0;
            let count = 0;
            let totalMins = 0;
            const weekBuckets = [0, 0, 0, 0, 0, 0, 0];

            history.forEach(o => {
                if (o.status !== 'delivered') return;
                const fee = getDeliveryPayout(o);
                const deliveredAt = o.deliveredAt?.toDate ? o.deliveredAt.toDate() : (o.createdAt?.toDate ? o.createdAt.toDate() : new Date());
                totalSum += fee;
                count += 1;
                if (deliveredAt >= sod) todaySum += fee;
                if (deliveredAt >= sow) {
                    weekSum += fee;
                    const wd = deliveredAt.getDay();
                    const idx = wd === 0 ? 6 : wd - 1;
                    weekBuckets[idx] += fee;
                }
                if (o.deliveredAt?.toDate && (o as any).acceptedAt?.toDate) {
                    totalMins += (o.deliveredAt.toDate().getTime() - (o as any).acceptedAt.toDate().getTime()) / 60000;
                }
            });

            setStats({ today: todaySum, week: weekSum, total: totalSum, count });
            setBarHeights(weekBuckets);
            setDutyMinutes(Math.round(totalMins));
            setRefreshing(false);
        });

        const unsubWallet = subscribeToWallet(currentUser.uid, setWallet);
        const unsubTxs = subscribeToTransactions(currentUser.uid, setTransactions);

        return () => {
            unsub();
            unsubWallet();
            unsubTxs();
        };
    }, [currentUser]);

    const maxBar = Math.max(...barHeights, 1);
    const creditTotal = transactions.filter(tx => tx.type === 'credit').reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const debitTotal = transactions.filter(tx => tx.type === 'debit').reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const incentiveTotal = transactions.filter(tx => tx.reason === 'incentive' || tx.reason === 'bonus').reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const penaltyTotal = transactions.filter(tx => tx.reason === 'penalty' || tx.reason === 'adjustment').reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const weeklyTarget = 2000;
    const weeklyProgress = Math.min(100, Math.round((stats.week / weeklyTarget) * 100));
    const settlementStatus = wallet?.balance && wallet.balance > 0 ? 'Ready for payout' : 'No payout due';

    return (
        <View style={S.root}>
            <View style={S.header}>
                <View style={S.headerArc} />
                <View style={S.headerRow}>
                    <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                        <ChevronLeft size={24} color="#fff" strokeWidth={2.5} />
                    </TouchableOpacity>
                    <View>
                        <Text style={S.headerTitle}>{t('earnings_title')}</Text>
                        <Text style={S.headerSub}>{t('earnings_subtitle')}</Text>
                    </View>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={S.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} tintColor={GREEN} />}
            >
                <View style={S.balanceCardShadow}>
                    <View style={S.balanceShadow2} />
                    <View style={S.balanceCard}>
                        <View style={S.shine} />
                        <View style={S.balanceTop}>
                            <View>
                                <Text style={S.bLabel}>{t('available_payout')}</Text>
                                <Text style={S.bAmount}>₹{wallet?.balance?.toLocaleString() || stats.total.toLocaleString()}</Text>
                            </View>
                            <View style={S.walletIcon}>
                                <Wallet size={28} color="#78350f" strokeWidth={2.5} />
                            </View>
                        </View>

                        <View style={S.targetRow}>
                            <Text style={S.targetLabel}>{t('daily_goal_progress')}</Text>
                            <Text style={S.targetPct}>{Math.min(100, Math.round((stats.today / 2000) * 100))}%</Text>
                        </View>
                        <View style={S.progBg}>
                            <View style={[S.progFill, { width: `${Math.min(100, Math.round((stats.today / 2000) * 100))}%` }]} />
                        </View>

                        <View style={S.bFooter}>
                            <TouchableOpacity style={S.withdrawBtn} onPress={() => navigation.navigate('Withdrawal')}>
                                <Text style={S.withdrawText}>{t('withdraw_now')}</Text>
                                <ArrowRight size={14} color={DARK} strokeWidth={2.5} />
                            </TouchableOpacity>
                            <Text style={S.settleTxt}>{settlementStatus} · {t('next_payout', { day: 'Tue' })}</Text>
                        </View>
                    </View>
                </View>

                <View style={S.settlementGrid}>
                    {[
                        { label: 'Credits', value: `₹${creditTotal}`, color: GREEN, bg: '#f0fdf4' },
                        { label: 'Debits', value: `₹${debitTotal}`, color: '#dc2626', bg: '#fef2f2' },
                        { label: 'Incentives', value: `₹${incentiveTotal || 0}`, color: '#7c3aed', bg: '#f5f3ff' },
                        { label: 'Penalties', value: `₹${penaltyTotal || 0}`, color: '#b45309', bg: '#fff7ed' },
                    ].map((item, idx) => (
                        <View key={idx} style={S.settlementCard}>
                            <View style={[S.settlementDot, { backgroundColor: item.bg }]}>
                                <View style={[S.settlementDotInner, { backgroundColor: item.color }]} />
                            </View>
                            <Text style={S.settlementValue}>{item.value}</Text>
                            <Text style={S.settlementLabel}>{item.label}</Text>
                        </View>
                    ))}
                </View>

                <View style={S.statsGrid}>
                    {[
                        { label: t('today'), value: `₹${stats.today}`, icon: Zap, color: GREEN, bg: '#f0fdf4' },
                        { label: t('this_week'), value: `₹${stats.week}`, icon: TrendingUp, color: '#7c3aed', bg: '#f5f3ff' },
                        { label: t('orders'), value: String(stats.count), icon: Package, color: '#0284c7', bg: '#f0f9ff' },
                        { label: t('duty_hrs'), value: dutyMinutes > 0 ? `${Math.floor(dutyMinutes / 60)}h ${dutyMinutes % 60}m` : '--', icon: Clock, color: '#c2410c', bg: '#fff7ed' },
                    ].map((m, i) => (
                        <View key={i} style={S.statCard}>
                            <View style={[S.statIcon, { backgroundColor: m.bg }]}>
                                <m.icon size={18} color={m.color} strokeWidth={2} />
                            </View>
                            <Text style={S.statVal}>{m.value}</Text>
                            <Text style={S.statLbl}>{m.label}</Text>
                        </View>
                    ))}
                </View>

                <View style={S.section}>
                    <View style={S.sectionHdr}>
                        <Text style={S.sectionTitle}>{t('weekly_summary')}</Text>
                        <TouchableOpacity style={S.viewAllBtn}>
                            <Text style={S.viewAllText}>{t('this_week')}</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={S.chartCard}>
                        {barHeights.map((h, i) => {
                            const isToday = i === TODAY_IDX;
                            const pct = h / maxBar;
                            return (
                                <View key={i} style={S.barCol}>
                                    {isToday && (
                                        <View style={S.barAmtTag}>
                                            <Text style={S.barAmtText}>₹{stats.today || 0}</Text>
                                        </View>
                                    )}
                                    <View style={S.barTrack}>
                                        <View style={[
                                            S.barFill,
                                            {
                                                height: `${Math.round(pct * 100)}%`,
                                                backgroundColor: isToday ? GREEN : YELLOW,
                                                shadowColor: isToday ? GREEN : YELLOW,
                                            }
                                        ]} />
                                    </View>
                                    <Text style={[S.barDay, isToday && { color: GREEN, fontWeight: '900' }]}>{DAYS[i]}</Text>
                                </View>
                            );
                        })}
                    </View>
                    <View style={S.weekTargetCard}>
                        <View style={S.weekTargetTop}>
                            <Text style={S.weekTargetLabel}>Weekly target</Text>
                            <Text style={S.weekTargetValue}>₹{stats.week.toLocaleString()} / ₹{weeklyTarget}</Text>
                        </View>
                        <View style={S.weekTargetBar}>
                            <View style={[S.weekTargetFill, { width: `${weeklyProgress}%` }]} />
                        </View>
                    </View>
                </View>

                <View style={S.section}>
                    <View style={S.sectionHdr}>
                        <Text style={S.sectionTitle}>{t('recent_deliveries')}</Text>
                        <TouchableOpacity><Text style={S.viewAllText}>{t('view_all')}</Text></TouchableOpacity>
                    </View>
                    {transactions.length === 0 ? (
                        <View style={S.emptyCard}>
                            <Feather name="inbox" size={32} color="#94a3b8" />
                            <Text style={S.emptyTxt}>{t('no_deliveries_yet')}</Text>
                        </View>
                    ) : (
                        transactions.map(tx => {
                            const isDebit = tx.type === 'debit';
                            return (
                                <View key={tx.id} style={S.histCard}>
                                    <View style={[S.histIcon, { backgroundColor: isDebit ? '#fef2f2' : '#f0fdf4' }]}>
                                        {isDebit ? <Feather name="arrow-up-right" size={16} color="#dc2626" /> : <ShieldCheck size={16} color={GREEN} strokeWidth={2} />}
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 14 }}>
                                        <Text style={S.histTitle}>{tx.reason === 'withdrawal_request' ? t('withdraw') : (tx.orderId ? `${t('order_hash')}#${tx.orderId.slice(-5).toUpperCase()}` : tx.reason)}</Text>
                                        <Text style={S.histSub}>
                                            {tx.timestamp?.toDate ? tx.timestamp.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : t('recently')}
                                        </Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={[S.histAmt, isDebit && S.cancelAmt]}>
                                            {isDebit ? '-' : '+'}₹{Math.abs(tx.amount)}
                                        </Text>
                                        <Text style={isDebit ? S.cancelTag : S.deliveredTag}>
                                            {tx.status || (isDebit ? t('pending') : 'delivered')}
                                        </Text>
                                    </View>
                                </View>
                            );
                        })
                    )}
                </View>

                <View style={S.incentiveBanner}>
                    <Zap size={18} color={DARK} fill={DARK} strokeWidth={0} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={S.incentiveTitle}>{t('complete_n_orders', { count: 15 })}</Text>
                        <Text style={S.incentiveSub}>{t('earn_bonus', { amount: 200 })}</Text>
                    </View>
                    <View style={S.incentiveCount}>
                        <Text style={S.incentiveCountText}>{stats.count}/15</Text>
                    </View>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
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
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: YELLOW + '18',
        bottom: -60,
        right: -40,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    backBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
    headerSub: { fontSize: 12, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
    scroll: { padding: 20 },
    balanceCardShadow: { marginBottom: 18, position: 'relative' },
    balanceShadow2: {
        position: 'absolute',
        bottom: -8,
        left: 8,
        right: -8,
        top: 8,
        borderRadius: 30,
        backgroundColor: '#b45309' + '30',
    },
    balanceCard: {
        backgroundColor: YELLOW,
        borderRadius: 28,
        padding: 24,
        overflow: 'hidden',
        shadowColor: '#b45309',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 12,
    },
    shine: {
        position: 'absolute',
        top: -30,
        right: 50,
        width: 80,
        height: 160,
        backgroundColor: 'rgba(255,255,255,0.2)',
        transform: [{ rotate: '20deg' }],
    },
    balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    bLabel: { fontSize: 11, fontWeight: '900', color: '#78350f', letterSpacing: 1.5, marginBottom: 6 },
    bAmount: { fontSize: 42, fontWeight: '900', color: '#1c1917', letterSpacing: -1 },
    walletIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    targetRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    targetLabel: { fontSize: 12, fontWeight: '700', color: '#92400e' },
    targetPct: { fontSize: 12, fontWeight: '900', color: '#1c1917' },
    progBg: { height: 7, backgroundColor: 'rgba(0,0,0,0.14)', borderRadius: 4, marginBottom: 18 },
    progFill: { height: 7, backgroundColor: '#1c1917', borderRadius: 4 },
    bFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    withdrawBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 16,
        paddingVertical: 9,
        borderRadius: 20,
    },
    withdrawText: { fontWeight: '900', fontSize: 13, color: DARK },
    settleTxt: { fontSize: 11, color: '#78350f', fontWeight: '700', flex: 1, textAlign: 'right' },
    settlementGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
    settlementCard: {
        width: (width - 50) / 2,
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    settlementDot: { width: 28, height: 28, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    settlementDotInner: { width: 10, height: 10, borderRadius: 5 },
    settlementValue: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 2 },
    settlementLabel: { fontSize: 11, color: '#64748b', fontWeight: '700' },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
    statCard: {
        width: (width - 52) / 2,
        backgroundColor: '#fff',
        borderRadius: 22,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    statIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    statVal: { fontSize: 22, fontWeight: '900', color: '#0f172a', marginBottom: 2 },
    statLbl: { fontSize: 12, color: '#64748b', fontWeight: '700' },
    section: { marginBottom: 28 },
    sectionHdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    sectionTitle: { fontSize: 17, fontWeight: '900', color: '#1e293b' },
    viewAllBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
    viewAllText: { fontSize: 12, fontWeight: '800', color: GREEN },
    chartCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        height: 200,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    barCol: { alignItems: 'center', flex: 1, gap: 8 },
    barAmtTag: {
        backgroundColor: GREEN + '15',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        marginBottom: 4,
    },
    barAmtText: { fontSize: 9, fontWeight: '900', color: GREEN },
    barTrack: { flex: 1, width: 12, backgroundColor: '#f1f5f9', borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
    barFill: { width: '100%', borderRadius: 6, shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 1 },
    barDay: { fontSize: 11, fontWeight: '700', color: '#94a3b8' },
    weekTargetCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginTop: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    weekTargetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    weekTargetLabel: { fontSize: 12, fontWeight: '800', color: '#64748b' },
    weekTargetValue: { fontSize: 12, fontWeight: '900', color: '#0f172a' },
    weekTargetBar: { height: 8, backgroundColor: '#e2e8f0', borderRadius: 999, overflow: 'hidden' },
    weekTargetFill: { height: '100%', backgroundColor: GREEN, borderRadius: 999 },
    histCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    histIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    histTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 2 },
    histSub: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
    histAmt: { fontSize: 16, fontWeight: '900', color: '#16a34a', marginBottom: 2 },
    cancelAmt: { color: '#94a3b8', textDecorationLine: 'line-through' },
    deliveredTag: { fontSize: 10, fontWeight: '800', color: GREEN },
    cancelTag: { fontSize: 10, fontWeight: '800', color: '#dc2626' },
    emptyCard: { alignItems: 'center', padding: 40, backgroundColor: '#fff', borderRadius: 24, gap: 12 },
    emptyTxt: { fontSize: 13, color: '#64748b', fontWeight: '600' },
    incentiveBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: YELLOW,
        padding: 18,
        borderRadius: 22,
        shadowColor: '#b45309',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 6,
    },
    incentiveTitle: { fontSize: 14, fontWeight: '900', color: DARK },
    incentiveSub: { fontSize: 12, color: '#78350f', fontWeight: '600', marginTop: 2 },
    incentiveCount: { backgroundColor: DARK, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
    incentiveCountText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
