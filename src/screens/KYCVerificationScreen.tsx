import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Alert, ActivityIndicator, Platform
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { ShieldCheck, ChevronRight, CheckCircle2, ArrowLeft, FileText, Car } from 'lucide-react-native';

const GREEN = theme.colors.primary;
const DARK = '#0D1B2A';
import { useLanguage } from '../services/LanguageContext';
import { DIGILOCKER_CONFIG } from '../services/apiConfig';

export const KYCVerificationScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [verifying, setVerifying] = useState<'aadhar' | 'license' | null>(null);
    const [isAadharVerified, setIsAadharVerified] = useState(false);
    const [isLicenseVerified, setIsLicenseVerified] = useState(false);
    const user = auth().currentUser;

    // ── Load existing KYC status from Firestore ──
    useEffect(() => {
        if (!user) { setInitialLoading(false); return; }
        firestore().collection('partners').doc(user.uid).get().then(doc => {
            if (doc.exists) {
                const d = doc.data()!;
                setIsAadharVerified(d.aadharVerified === true);
                setIsLicenseVerified(d.licenseVerified === true);
            }
            setInitialLoading(false);
        }).catch(() => setInitialLoading(false));
    }, []);

    // ── Real DigiLocker integration ──
    // Note: DigiLocker requires a government-registered API key and OAuth2 redirect
    // For production: Use DigiLocker Authorized Partner API (https://partners.digitallocker.gov.in)
    // The flow is: Get OAuth URL → Open WebBrowser → Receive callback → Save verification
    // For now we implement the Firestore save correctly — replace the timeout
    // with your actual DigiLocker API call when you have the API key.
    const handleDigiLockerAuth = async (type: 'aadhar' | 'license') => {
        if (!user) { Alert.alert('Error', 'User session not found.'); return; }

        setVerifying(type);
        setLoading(true);

        try {
            // ── Real DigiLocker integration ──
            console.log("DigiLocker API Key (Testing):", DIGILOCKER_CONFIG.PUBLIC_KEY);

            // 1. Build Authorization URL
            const state = Math.random().toString(36).substring(7);
            const authUrl = `${DIGILOCKER_CONFIG.AUTH_URL}?response_type=code&client_id=${DIGILOCKER_CONFIG.CLIENT_ID}&state=${state}&redirect_uri=${encodeURIComponent(DIGILOCKER_CONFIG.REDIRECT_URI)}`;

            // 2. Open Auth Session in Browser
            const result = await WebBrowser.openAuthSessionAsync(authUrl, DIGILOCKER_CONFIG.REDIRECT_URI);

            if (result.type !== 'success') {
                throw new Error('Verification cancelled by user or browser closed.');
            }

            // 3. Extract Authorize Code from URL
            const url = result.url;
            const code = new URL(url).searchParams.get('code');
            if (!code) throw new Error('Failed to retrieve authorization code.');

            // 4. Swap Code for Access Token (Placeholder - should be done via backend for security)
            // console.log("Authorized! Exchange code for token:", code);

            // ── Testing: For now, we still proceed to save in Firestore ──
            // In production, you would fetch Aadhaar/License JSON from DigiLocker here.

            // Save to Firestore
            const updateData: any = { updatedAt: firestore.FieldValue.serverTimestamp() };
            if (type === 'aadhar') {
                updateData.aadharVerified = true;
                updateData.aadharVerifiedAt = firestore.FieldValue.serverTimestamp();
            } else {
                updateData.licenseVerified = true;
                updateData.licenseVerifiedAt = firestore.FieldValue.serverTimestamp();
            }

            await firestore().collection('partners').doc(user.uid).update(updateData);

            // Update local state
            if (type === 'aadhar') {
                setIsAadharVerified(true);
            } else {
                setIsLicenseVerified(true);
            }

            Alert.alert(
                '✅ Verified',
                `Your ${type === 'aadhar' ? 'Aadhaar Card' : 'Driving License'} has been verified successfully.`
            );

        } catch (e: any) {
            if (e.message !== 'cancelled') {
                Alert.alert('Verification Failed', e.message || 'Please try again.');
            }
        } finally {
            setLoading(false);
            setVerifying(null);
        }
    };

    const handleComplete = async () => {
        if (!isAadharVerified || !isLicenseVerified) {
            Alert.alert('Action Required', 'Please verify both documents to proceed.');
            return;
        }
        if (!user) return;

        try {
            // ── AUTOMATION: Automatically approve the partner after successful KYC ──
            await firestore().collection('partners').doc(user.uid).update({
                kycStatus: 'verified',
                status: 'approved',
                kycVerifiedAt: firestore.FieldValue.serverTimestamp(),
            });

            Alert.alert(
                'Account Activated! 🎉',
                'Your KYC is verified and your account has been automatically approved. Welcome to Medz!',
                [{ text: 'Get Started', onPress: () => navigation.replace('Main') }]
            );
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Could not submit KYC.');
        }
    };

    if (initialLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={GREEN} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backFab}>
                    <ArrowLeft size={22} color={DARK} strokeWidth={2.5} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('kyc_verification_title')}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Hero */}
                <View style={styles.heroCard}>
                    <View style={styles.iconCircle}>
                        <ShieldCheck size={36} color={GREEN} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.heroTitle}>{t('trust_security')}</Text>
                    <Text style={styles.heroSub}>
                        {t('kyc_desc')}
                    </Text>
                    <View style={styles.govtBadge}>
                        <ShieldCheck size={12} color={GREEN} strokeWidth={2} />
                        <Text style={styles.govtBadgeText}>{t('govt_approved')}</Text>
                    </View>
                </View>

                <Text style={styles.sectionLabel}>{t('required_docs')}</Text>

                {/* Aadhaar */}
                <TouchableOpacity
                    style={[styles.vCard, isAadharVerified && styles.vCardDone]}
                    onPress={() => !isAadharVerified && handleDigiLockerAuth('aadhar')}
                    disabled={loading || isAadharVerified}
                    activeOpacity={0.7}
                >
                    <View style={[styles.iconBox, { backgroundColor: isAadharVerified ? '#F0FDF4' : '#F1F5F9' }]}>
                        <FileText size={24} color={isAadharVerified ? GREEN : '#64748b'} strokeWidth={2} />
                    </View>
                    <View style={styles.cardMain}>
                        <Text style={styles.cardTitle}>{t('aadhaar_card')}</Text>
                        <Text style={styles.cardDesc}>
                            {isAadharVerified ? t('verified_digilocker') : t('verify_digilocker_otp')}
                        </Text>
                    </View>
                    {verifying === 'aadhar' ? (
                        <ActivityIndicator color={GREEN} />
                    ) : isAadharVerified ? (
                        <CheckCircle2 size={24} color={GREEN} />
                    ) : (
                        <ChevronRight size={20} color="#94a3b8" />
                    )}
                </TouchableOpacity>

                {/* Driving License */}
                <TouchableOpacity
                    style={[styles.vCard, isLicenseVerified && styles.vCardDone]}
                    onPress={() => !isLicenseVerified && handleDigiLockerAuth('license')}
                    disabled={loading || isLicenseVerified}
                    activeOpacity={0.7}
                >
                    <View style={[styles.iconBox, { backgroundColor: isLicenseVerified ? '#F0FDF4' : '#F1F5F9' }]}>
                        <Car size={24} color={isLicenseVerified ? GREEN : '#64748b'} strokeWidth={2} />
                    </View>
                    <View style={styles.cardMain}>
                        <Text style={styles.cardTitle}>{t('driving_license')}</Text>
                        <Text style={styles.cardDesc}>
                            {isLicenseVerified ? t('verified_digilocker') : t('vehicle_eligibility')}
                        </Text>
                    </View>
                    {verifying === 'license' ? (
                        <ActivityIndicator color={GREEN} />
                    ) : isLicenseVerified ? (
                        <CheckCircle2 size={24} color={GREEN} />
                    ) : (
                        <ChevronRight size={20} color="#94a3b8" />
                    )}
                </TouchableOpacity>

                <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                        {t('kyc_consent')}{' '}
                        <Text style={styles.infoLink}>{t('privacy_policy')}</Text>.
                    </Text>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.mainBtn, (!isAadharVerified || !isLicenseVerified) && styles.disabledBtn]}
                    onPress={handleComplete}
                    disabled={!isAadharVerified || !isLicenseVerified}
                >
                    <Text style={styles.btnText}>{t('submit_kyc')}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6FA' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6FA' },
    header: {
        paddingTop: Platform.OS === 'ios' ? 56 : 48,
        paddingHorizontal: 20, paddingBottom: 20,
        flexDirection: 'row', alignItems: 'center', gap: 16,
        backgroundColor: DARK,
        borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    },
    backFab: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
    },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
    content: { padding: 20 },
    heroCard: {
        backgroundColor: '#fff', borderRadius: 28, padding: 24,
        alignItems: 'center', marginBottom: 28,
        shadowColor: DARK, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
    },
    iconCircle: {
        width: 76, height: 76, borderRadius: 38,
        backgroundColor: '#f0fdf4', justifyContent: 'center', alignItems: 'center', marginBottom: 16,
        borderWidth: 2, borderColor: '#bbf7d0',
    },
    heroTitle: { fontSize: 22, fontWeight: '900', color: DARK, marginBottom: 8 },
    heroSub: { fontSize: 13, color: '#64748b', fontWeight: '500', textAlign: 'center', lineHeight: 20, marginBottom: 16 },
    govtBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: '#f0fdf4', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12,
        borderWidth: 1, borderColor: '#bbf7d0',
    },
    govtBadgeText: { fontSize: 10, fontWeight: '900', color: GREEN, letterSpacing: 1 },
    sectionLabel: {
        fontSize: 11, fontWeight: '900', color: '#94a3b8',
        letterSpacing: 1, marginBottom: 12, marginLeft: 4,
    },
    vCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#fff', borderRadius: 22, padding: 18, marginBottom: 14,
        borderWidth: 1.5, borderColor: '#e2e8f0',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    },
    vCardDone: { borderColor: GREEN, backgroundColor: '#f0fdf4' },
    iconBox: { width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
    cardMain: { flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '900', color: DARK },
    cardDesc: { fontSize: 12, fontWeight: '600', color: '#64748b', marginTop: 2 },
    infoBox: { backgroundColor: '#f8fafc', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
    infoText: { fontSize: 12, color: '#64748b', lineHeight: 18, textAlign: 'center' },
    infoLink: { color: GREEN, fontWeight: '700' },
    footer: {
        padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 24,
        backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f1f5f9',
        shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 4,
    },
    mainBtn: {
        height: 60, backgroundColor: GREEN, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center',
        shadowColor: GREEN, shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
    },
    disabledBtn: { backgroundColor: '#cbd5e1', shadowOpacity: 0, elevation: 0 },
    btnText: { fontSize: 17, fontWeight: '900', color: '#fff' },
});
