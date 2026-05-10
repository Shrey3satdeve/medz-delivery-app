import React, { useEffect, useRef, useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Animated, Platform, Easing
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import { Clock, ShieldCheck, CheckCircle2, ChevronRight, LogOut, RefreshCcw } from 'lucide-react-native';
import { useLanguage } from '../services/LanguageContext';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

export const WaitingApprovalScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [partnerName, setPartnerName] = useState('');
    const [kycStatus, setKycStatus] = useState<string>('not_submitted');
    const [partnerStatus, setPartnerStatus] = useState<string>('pending');
    const [rejectionReason, setRejectionReason] = useState('');
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const rotateAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.12, duration: 900, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
            ])
        ).start();
        Animated.loop(
            Animated.timing(rotateAnim, { toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true })
        ).start();
    }, []);

    useEffect(() => {
        const user = auth().currentUser;
        if (!user) return;

        const unsub = firestore().collection('partners').doc(user.uid).onSnapshot(doc => {
            if (!doc.exists) return;
            const d = doc.data()!;
            setPartnerName(d.name || '');
            setKycStatus(d.kycStatus || 'not_submitted');
            setPartnerStatus(d.status || 'pending');
            setRejectionReason(d.kycRejectionReason || '');

            if (d.status === 'approved') {
                unsub();
                navigation.replace('Main');
            }
        });

        return () => unsub();
    }, []);

    const handleLogout = async () => {
        try {
            await auth().signOut();
        } catch (e: any) {
            if (e.code !== 'auth/no-current-user') {
                console.log('Logout error:', e);
            }
        }
    };

    const spin = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
    const stepItems = [
        { id: 1, label: 'Registration submitted', done: true },
        { id: 2, label: partnerStatus === 'rejected' ? 'Review rejected' : 'Document verification', done: partnerStatus === 'approved' || partnerStatus === 'under_review' || partnerStatus === 'pending_review', active: partnerStatus === 'under_review' || partnerStatus === 'pending_review' },
        { id: 3, label: 'Admin approval', done: partnerStatus === 'approved', active: partnerStatus === 'approved' },
        { id: 4, label: 'Account activated', done: partnerStatus === 'approved', active: partnerStatus === 'approved' },
    ];

    return (
        <View style={S.root}>
            <View style={S.header}>
                <View style={S.headerArc} />
                <Text style={S.greeting}>
                    {partnerName ? `Hey, ${partnerName.split(' ')[0]}!` : t('welcome')}
                </Text>
                <Text style={S.headerSub}>
                    {partnerStatus === 'rejected' ? 'Your submission needs one more pass' : t('under_review')}
                </Text>
            </View>

            <View style={S.statusCard}>
                <Animated.View style={[S.clockWrapper, { transform: [{ scale: pulseAnim }, { rotate: spin }] }]}>
                    <View style={S.clockCircle}>
                        <Clock size={40} color={DARK} strokeWidth={1.5} />
                    </View>
                </Animated.View>

                <Text style={S.statusTitle}>
                    {partnerStatus === 'rejected' ? 'Documents need correction' : t('application_under_review')}
                </Text>
                <Text style={S.statusSub}>
                    {partnerStatus === 'rejected'
                        ? (rejectionReason || 'Update the requested details and resubmit KYC.')
                        : 'Medz admins review onboarding manually to keep partner quality high.'}
                </Text>

                <View style={S.steps}>
                    {stepItems.map((step) => (
                        <View key={step.id} style={S.stepRow}>
                            <View style={[S.stepDot, step.done && S.stepDotDone, step.active && S.stepDotActive]}>
                                {step.done ? (
                                    <CheckCircle2 size={14} color="#fff" strokeWidth={2.5} />
                                ) : (
                                    <Text style={[S.stepNum, step.active && { color: '#fff' }]}>{step.id}</Text>
                                )}
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[S.stepLabel, step.done && S.stepLabelDone, step.active && S.stepLabelActive]}>
                                    {step.label}
                                </Text>
                                {step.active && <Text style={S.stepSubText}>In progress</Text>}
                            </View>
                            {step.done && <CheckCircle2 size={18} color={GREEN} strokeWidth={2} />}
                        </View>
                    ))}
                </View>
            </View>

            {!['submitted', 'under_review', 'verified'].includes(kycStatus) && partnerStatus !== 'rejected' && (
                <TouchableOpacity style={S.kycCta} onPress={() => navigation.navigate('AadhaarBenefits')}>
                    <View style={S.kycIcon}>
                        <ShieldCheck size={22} color={DARK} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={S.kycTitle}>{t('kyc_cta_title')}</Text>
                        <Text style={S.kycSub}>{t('kyc_cta_sub')}</Text>
                    </View>
                    <ChevronRight size={18} color={DARK} strokeWidth={2.5} />
                </TouchableOpacity>
            )}

            {partnerStatus === 'rejected' && (
                <TouchableOpacity
                    style={[S.kycCta, { backgroundColor: '#fff7ed' }]}
                    onPress={() => navigation.navigate('KYCVerification')}
                >
                    <View style={[S.kycIcon, { backgroundColor: '#ffedd5' }]}>
                        <RefreshCcw size={22} color={DARK} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={S.kycTitle}>Resubmit KYC</Text>
                        <Text style={S.kycSub}>Fix the requested details and send it again.</Text>
                    </View>
                    <ChevronRight size={18} color={DARK} strokeWidth={2.5} />
                </TouchableOpacity>
            )}

            <View style={S.chips}>
                <View style={S.chip}>
                    <Text style={S.chipEmoji}>📞</Text>
                    <Text style={S.chipText}>Support: 9156330140</Text>
                </View>
                <View style={S.chip}>
                    <Text style={S.chipEmoji}>📬</Text>
                    <Text style={S.chipText}>support.medz.in</Text>
                </View>
            </View>

            <TouchableOpacity style={S.logoutBtn} onPress={handleLogout}>
                <LogOut size={16} color="#dc2626" strokeWidth={2} />
                <Text style={S.logoutText}>{t('diff_account')}</Text>
            </TouchableOpacity>
        </View>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 48 : 36,
        paddingHorizontal: 24,
        paddingBottom: 24,
        borderBottomLeftRadius: 36,
        borderBottomRightRadius: 36,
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
        backgroundColor: YELLOW + '20',
        bottom: -60,
        right: -40,
    },
    greeting: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 6 },
    headerSub: { fontSize: 14, color: '#94a3b8', fontWeight: '600' },
    statusCard: {
        backgroundColor: '#fff',
        margin: 20,
        borderRadius: 28,
        padding: 24,
        alignItems: 'center',
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.10,
        shadowRadius: 16,
        elevation: 6,
    },
    clockWrapper: { marginBottom: 16 },
    clockCircle: {
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: YELLOW,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#b45309',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    statusTitle: { fontSize: 22, fontWeight: '900', color: DARK, marginBottom: 8, textAlign: 'center' },
    statusSub: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
    steps: { width: '100%', gap: 0 },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    stepDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#e2e8f0',
    },
    stepDotDone: { backgroundColor: GREEN, borderColor: GREEN },
    stepDotActive: { backgroundColor: DARK, borderColor: DARK },
    stepNum: { fontSize: 12, fontWeight: '900', color: '#94a3b8' },
    stepLabel: { fontSize: 14, fontWeight: '700', color: '#94a3b8' },
    stepLabelDone: { color: GREEN, fontWeight: '800' },
    stepLabelActive: { color: DARK, fontWeight: '900' },
    stepSubText: { fontSize: 11, color: '#64748b', fontWeight: '600', marginTop: 2 },
    kycCta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: YELLOW,
        marginHorizontal: 20,
        marginBottom: 16,
        borderRadius: 22,
        padding: 18,
        shadowColor: '#b45309',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 5,
    },
    kycIcon: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    kycTitle: { fontSize: 15, fontWeight: '900', color: DARK },
    kycSub: { fontSize: 12, color: '#78350f', fontWeight: '600', marginTop: 2 },
    chips: { flexDirection: 'row', gap: 10, marginHorizontal: 20, marginBottom: 24 },
    chip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    chipEmoji: { fontSize: 16 },
    chipText: { fontSize: 11, fontWeight: '700', color: '#475569', flex: 1 },
    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
    },
    logoutText: { fontSize: 13, fontWeight: '800', color: '#dc2626' },
});
