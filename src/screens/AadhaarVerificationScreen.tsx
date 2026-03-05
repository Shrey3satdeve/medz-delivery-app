import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, TextInput,
    Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator
} from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '../services/LanguageContext';

// ──────────────────────────────────────────────────────────────
// NOTE FOR PRODUCTION:
// To integrate real Aadhaar OTP verification via Surepass:
//   1. Get an API key from https://surepass.io/aadhaar-ocr-api/
//   2. Call POST /aadhaar-v2/generate-otp with { id_number: aadhaar }
//   3. Store the returned client_id
//   4. Navigate to OTP entry screen, then verify with /submit-otp
//   5. On success, save to Firestore partners/uid
//
// Alternatively, use DigiLocker OAuth via KYCVerificationScreen
// which is already wired up in this app (Go Back → KYCVerification)
// ──────────────────────────────────────────────────────────────

const GREEN = theme.colors.primary;
const DARK = '#0D1B2A';

export const AadhaarVerificationScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [aadhaar, setAadhaar] = useState('');
    const [loading, setLoading] = useState(false);

    const formatAadhaar = (val: string) => val.replace(/\D/g, '').slice(0, 12);

    const handleContinue = () => {
        if (aadhaar.length < 12) {
            Alert.alert(t('invalid_aadhaar'), t('enter_complete_aadhaar'));
            return;
        }
        // Redirect to DigiLocker-based KYC since we don't have Surepass API yet
        Alert.alert(
            t('verify_digilocker_title'),
            t('digilocker_instruction'),
            [
                { text: t('cancel'), style: 'cancel' },
                { text: t('continue'), onPress: () => navigation.navigate('KYCVerification') }
            ]
        );
    };

    const isValid = aadhaar.length === 12;

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={S.root}
        >
            <View style={S.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={S.backBtn}>
                    <ArrowLeft size={22} color="#fff" strokeWidth={2.5} />
                </TouchableOpacity>
                <Text style={S.headerTitle}>{t('aadhaar_verification')}</Text>
            </View>

            <ScrollView contentContainerStyle={S.content} keyboardShouldPersistTaps="handled">
                <View style={S.illoContainer}>
                    <View style={S.iconCircle}>
                        <MaterialCommunityIcons name="card-account-details-outline" size={60} color={GREEN} />
                    </View>
                    <View style={S.secureBadge}>
                        <ShieldCheck size={18} color="#fff" fill={GREEN} />
                    </View>
                </View>

                <Text style={S.instruction}>{t('enter_aadhaar_instruction')}</Text>
                <Text style={S.sub}>
                    {t('aadhaar_privacy_note')}
                </Text>

                <View style={S.inputSection}>
                    <Text style={S.label}>{t('aadhaar_number_label')}</Text>
                    <TextInput
                        style={[S.input, isValid && S.inputValid]}
                        placeholder={t('aadhaar_placeholder')}
                        placeholderTextColor="#94a3b8"
                        keyboardType="numeric"
                        maxLength={12}
                        value={aadhaar}
                        onChangeText={t => setAadhaar(formatAadhaar(t))}
                        autoFocus
                    />
                    <Text style={S.helper}>{t('aadhaar_mobile_linked')}</Text>
                </View>

                <TouchableOpacity
                    style={[S.mainBtn, !isValid && S.disabledBtn]}
                    onPress={handleContinue}
                    disabled={!isValid || loading}
                >
                    {loading
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={S.btnText}>{t('continue_verification')}</Text>}
                </TouchableOpacity>

                <View style={S.disclaimer}>
                    <Text style={S.disclaimerText}>
                        {t('aadhaar_consent_prefix')}
                        <Text style={S.disclaimerLink}>{t('privacy_policy')}</Text> &amp;{' '}
                        <Text style={S.disclaimerLink}>{t('terms_of_service')}</Text>.
                    </Text>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: DARK, paddingTop: Platform.OS === 'ios' ? 56 : 48,
        paddingHorizontal: 20, paddingBottom: 20,
        flexDirection: 'row', alignItems: 'center', gap: 16,
        borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    },
    backBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
    },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
    content: { padding: 24, paddingTop: 32, alignItems: 'center' },
    illoContainer: { position: 'relative', marginBottom: 24 },
    iconCircle: {
        width: 110, height: 110, borderRadius: 55,
        backgroundColor: '#f0fdf4', justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#bbf7d0',
    },
    secureBadge: {
        position: 'absolute', bottom: 4, right: 0,
        backgroundColor: GREEN, borderRadius: 12, padding: 3,
    },
    instruction: { fontSize: 20, fontWeight: '900', color: DARK, textAlign: 'center', marginBottom: 8 },
    sub: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20, marginBottom: 28 },
    inputSection: { width: '100%', marginBottom: 16 },
    label: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1.5, marginBottom: 8 },
    input: {
        backgroundColor: '#fff', borderRadius: 18, padding: 18,
        fontSize: 22, fontWeight: '900', color: DARK, textAlign: 'center',
        letterSpacing: 6,
        borderWidth: 1.5, borderColor: '#e2e8f0',
        width: '100%',
    },
    inputValid: { borderColor: GREEN },
    helper: { fontSize: 12, color: '#94a3b8', marginTop: 8, textAlign: 'center', fontWeight: '600' },
    mainBtn: {
        width: '100%', height: 60, backgroundColor: GREEN, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center', marginTop: 8, marginBottom: 20,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
    },
    disabledBtn: { backgroundColor: '#cbd5e1', shadowOpacity: 0, elevation: 0 },
    btnText: { color: '#fff', fontSize: 17, fontWeight: '900' },
    disclaimer: { paddingHorizontal: 8 },
    disclaimerText: { fontSize: 11, color: '#94a3b8', textAlign: 'center', lineHeight: 18 },
    disclaimerLink: { color: GREEN, fontWeight: '700' },
});
