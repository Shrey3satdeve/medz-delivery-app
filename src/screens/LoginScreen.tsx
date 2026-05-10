import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, TextInput, Image,
    ActivityIndicator, Platform, KeyboardAvoidingView, ScrollView, Animated, Alert
} from 'react-native';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { ShieldCheck, Phone, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react-native';
import { useLanguage } from '../services/LanguageContext';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

type AuthMode = 'phone' | 'email';

export const LoginScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();

    // Auth mode toggle
    const [authMode, setAuthMode] = useState<AuthMode>('phone');

    // Phone OTP state
    const [phoneNumber, setPhoneNumber] = useState('');
    const [code, setCode] = useState('');
    const [confirm, setConfirm] = useState<any>(null);
    const [resendTimer, setResendTimer] = useState(0);

    // Email state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const btnScale = useRef(new Animated.Value(1)).current;
    const modeAnim = useRef(new Animated.Value(0)).current;

    const demoEmail = 'medztester001@example.com';
    const demoPassword = 'MedzTest123';

    useEffect(() => {
        let interval: any;
        if (resendTimer > 0) {
            interval = setInterval(() => {
                setResendTimer(current => current - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [resendTimer]);

    const switchMode = (mode: AuthMode) => {
        setAuthMode(mode);
        setError('');
        setConfirm(null);
        setCode('');
        Animated.spring(modeAnim, {
            toValue: mode === 'phone' ? 0 : 1,
            useNativeDriver: false,
            friction: 7,
        }).start();
    };

    const animBtn = () => {
        Animated.sequence([
            Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
            Animated.spring(btnScale, { toValue: 1, friction: 4, useNativeDriver: true }),
        ]).start();
    };

    const getFirebaseError = (code: string, message: string): string => {
        const map: Record<string, string> = {
            'auth/invalid-phone-number': 'Invalid phone number format.',
            'auth/user-disabled': 'This account has been disabled.',
            'auth/too-many-requests': 'Too many attempts. Try later.',
            'auth/billing-not-enabled': 'Firebase billing is not enabled for this project. OTP cannot be sent yet.',
            'auth/invalid-verification-code': 'Incorrect OTP. Please try again.',
            'auth/network-request-failed': 'No internet connection.',
            'auth/session-expired': 'The OTP has expired. Please resend.',
            'auth/wrong-password': 'Incorrect password. Please try again.',
            'auth/user-not-found': 'No account found with this email.',
            'auth/email-already-in-use': 'An account already exists with this email.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/weak-password': 'Password must be at least 6 characters.',
        };
        return map[code] || message || `Error: ${code}`;
    };

    // ── Phone Auth ──────────────────────────────────
    const signInWithPhoneNumber = async () => {
        if (!phoneNumber || phoneNumber.length < 10) {
            setError('Please enter a valid phone number'); return;
        }
        const fullPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
        setError('');
        animBtn();
        setLoading(true);
        try {
            const confirmation = await auth().signInWithPhoneNumber(fullPhone);
            setConfirm(confirmation);
            setResendTimer(30);
        } catch (e: any) {
            setError(getFirebaseError(e.code, e.message));
        } finally { setLoading(false); }
    };

    const confirmCode = async () => {
        if (!code || code.length < 6) {
            setError('Please enter the 6-digit OTP'); return;
        }
        setError('');
        animBtn();
        setLoading(true);
        try {
            await confirm.confirm(code);
        } catch (e: any) {
            setError(getFirebaseError(e.code, e.message));
        } finally { setLoading(false); }
    };

    // ── Email Auth ──────────────────────────────────
    const handleEmailAuth = async () => {
        if (!email || !password) {
            setError('Please fill in all fields.'); return;
        }
        setError('');
        animBtn();
        setLoading(true);
        try {
            if (isSignUp) {
                await auth().createUserWithEmailAndPassword(email.trim(), password);
            } else {
                await auth().signInWithEmailAndPassword(email.trim(), password);
            }
        } catch (e: any) {
            setError(getFirebaseError(e.code, e.message));
        } finally { setLoading(false); }
    };

    const handleForgotPassword = async () => {
        if (!email) {
            setError('Enter your email first to reset password.'); return;
        }
        try {
            await auth().sendPasswordResetEmail(email.trim());
            Alert.alert('Password Reset', 'Check your email for a reset link.');
        } catch (e: any) {
            setError(getFirebaseError(e.code, e.message));
        }
    };

    const handleDemoLogin = async () => {
        if (!__DEV__) {
            setError('Demo rider access is disabled in production builds.');
            return;
        }
        setError('');
        animBtn();
        setLoading(true);
        try {
            let userCredential;
            try {
                userCredential = await auth().signInWithEmailAndPassword(demoEmail, demoPassword);
            } catch (signInError: any) {
                if (signInError?.code === 'auth/user-not-found' || signInError?.code === 'auth/wrong-password' || signInError?.code === 'auth/invalid-credential') {
                    userCredential = await auth().createUserWithEmailAndPassword(demoEmail, demoPassword);
                } else {
                    throw signInError;
                }
            }

            const user = userCredential.user;
            await firestore().collection('partners').doc(user.uid).set({
                name: 'Demo Rider',
                phone: user.phoneNumber ?? '0000000000',
                vehicleNumber: 'MH12AB1234',
                licenseNumber: 'DL0420110001234',
                dob: '1995-08-17',
                emergencyContact: '9876543210',
                city: 'Mumbai',
                zone: 'Andheri',
                shiftPreference: 'Flexible',
                upiId: 'demo@upi',
                vehicleType: 'Bike',
                isOnline: false,
                dutyMode: 'offline',
                status: 'approved',
                kycStatus: 'approved',
                activeOrderId: null,
                totalOrders: 128,
                rating: 4.9,
                demoProfile: true,
                createdAt: firestore.FieldValue.serverTimestamp(),
                updatedAt: firestore.FieldValue.serverTimestamp(),
                lastSeen: firestore.FieldValue.serverTimestamp(),
            }, { merge: true });

            navigation.reset({
                index: 0,
                routes: [{ name: 'Main' }],
            });
        } catch (e: any) {
            setError(getFirebaseError(e.code, e.message));
        } finally {
            setLoading(false);
        }
    };

    const indicatorLeft = modeAnim.interpolate({
        inputRange: [0, 1], outputRange: ['2%', '51%'],
    });

    return (
        <KeyboardAvoidingView style={S.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

                {/* Brand */}
                <View style={S.brand}>
                    <View style={S.brandCircle}>
                        <Image source={require('../../assets/icon.png')} style={S.brandLogo} resizeMode="contain" />
                    </View>
                    <Text style={S.brandName}>{t('brand_name')}</Text>
                    <Text style={S.brandTagline}>{t('brand_tagline')}</Text>
                </View>

                {/* Mode Switcher */}
                <View style={S.switcher}>
                    <Animated.View style={[S.switchIndicator, { left: indicatorLeft }]} />
                    <TouchableOpacity style={S.switchTab} onPress={() => switchMode('phone')}>
                        <Phone size={14} color={authMode === 'phone' ? '#fff' : '#64748b'} strokeWidth={2.5} />
                        <Text style={[S.switchLabel, authMode === 'phone' && S.switchLabelActive]}>
                            Phone OTP
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={S.switchTab} onPress={() => switchMode('email')}>
                        <Mail size={14} color={authMode === 'email' ? '#fff' : '#64748b'} strokeWidth={2.5} />
                        <Text style={[S.switchLabel, authMode === 'email' && S.switchLabelActive]}>
                            Email
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Login Card */}
                <View style={S.card}>
                    <View style={S.cardAccent} />

                    {authMode === 'phone' ? (
                        <>
                            <Text style={S.cardTitle}>
                                {!confirm ? t('login_title') : t('otp_title')}
                            </Text>
                            <Text style={S.cardSub}>
                                {!confirm ? t('login_subtitle') : `${t('otp_subtitle')} +91${phoneNumber}`}
                            </Text>

                            {/* Phone Input */}
                            {!confirm ? (
                                <View style={S.inputWrap}>
                                    <View style={S.phonePrefix}>
                                        <Text style={S.prefixText}>+91</Text>
                                    </View>
                                    <TextInput
                                        style={[S.input, { flex: 1 }]}
                                        placeholder={t('mobile_placeholder')}
                                        placeholderTextColor="#94a3b8"
                                        keyboardType="phone-pad"
                                        value={phoneNumber}
                                        onChangeText={v => { setPhoneNumber(v.replace(/[^0-9]/g, '')); setError(''); }}
                                        maxLength={10}
                                    />
                                </View>
                            ) : (
                                <View style={S.inputWrap}>
                                    <TextInput
                                        style={S.input}
                                        placeholder={t('otp_placeholder')}
                                        placeholderTextColor="#94a3b8"
                                        keyboardType="number-pad"
                                        value={code}
                                        onChangeText={v => { setCode(v.replace(/[^0-9]/g, '')); setError(''); }}
                                        maxLength={6}
                                        autoFocus
                                    />
                                </View>
                            )}

                            {error !== '' && <View style={S.errorBox}><Text style={S.errorText}>⚠️  {error}</Text></View>}

                            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
                                <TouchableOpacity
                                    style={[S.mainBtn, (loading || (!confirm && phoneNumber.length < 10) || (confirm && code.length < 6)) && S.disabledBtn]}
                                    onPress={!confirm ? signInWithPhoneNumber : confirmCode}
                                    disabled={loading || (!confirm && phoneNumber.length < 10) || (confirm && code.length < 6)}
                                    activeOpacity={0.9}
                                >
                                    {loading ? <ActivityIndicator color="#fff" /> : <>
                                        <Text style={S.btnText}>{!confirm ? t('get_otp') : t('verify_continue')}</Text>
                                        <ArrowRight size={18} color="#fff" strokeWidth={2.5} />
                                    </>}
                                </TouchableOpacity>
                            </Animated.View>

                            {confirm && (
                                <View style={S.otpActions}>
                                    <TouchableOpacity style={S.actionBtn} onPress={() => { setConfirm(null); setCode(''); setError(''); }}>
                                        <Text style={S.actionText}>{t('change_number')}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[S.actionBtn, resendTimer > 0 && S.disabledAction]}
                                        onPress={signInWithPhoneNumber}
                                        disabled={resendTimer > 0 || loading}
                                    >
                                        <Text style={[S.actionText, resendTimer > 0 && { color: '#94a3b8' }]}>
                                            {resendTimer > 0 ? `${t('resend_in')} ${resendTimer}s` : t('resend_otp')}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </>
                    ) : (
                        <>
                            <Text style={S.cardTitle}>{isSignUp ? 'Create Account' : 'Welcome Back'}</Text>
                            <Text style={S.cardSub}>
                                {isSignUp ? 'Register with your email to get started' : 'Sign in with your email and password'}
                            </Text>

                            {/* Email Input */}
                            <View style={S.inputWrap}>
                                <View style={S.inputIcon}><Mail size={18} color="#64748b" strokeWidth={2} /></View>
                                <TextInput
                                    style={[S.input, { flex: 1 }]}
                                    placeholder="Email address"
                                    placeholderTextColor="#94a3b8"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    value={email}
                                    onChangeText={v => { setEmail(v); setError(''); }}
                                />
                            </View>

                            {/* Password Input */}
                            <View style={S.inputWrap}>
                                <View style={S.inputIcon}><Lock size={18} color="#64748b" strokeWidth={2} /></View>
                                <TextInput
                                    style={[S.input, { flex: 1 }]}
                                    placeholder="Password"
                                    placeholderTextColor="#94a3b8"
                                    secureTextEntry={!showPassword}
                                    value={password}
                                    onChangeText={v => { setPassword(v); setError(''); }}
                                />
                                <TouchableOpacity style={S.eyeBtn} onPress={() => setShowPassword(p => !p)}>
                                    {showPassword
                                        ? <EyeOff size={18} color="#64748b" strokeWidth={2} />
                                        : <Eye size={18} color="#64748b" strokeWidth={2} />}
                                </TouchableOpacity>
                            </View>

                            {error !== '' && <View style={S.errorBox}><Text style={S.errorText}>⚠️  {error}</Text></View>}

                            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
                                <TouchableOpacity
                                    style={[S.mainBtn, (loading || !email || !password) && S.disabledBtn]}
                                    onPress={handleEmailAuth}
                                    disabled={loading || !email || !password}
                                    activeOpacity={0.9}
                                >
                                    {loading ? <ActivityIndicator color="#fff" /> : <>
                                        <Text style={S.btnText}>{isSignUp ? 'Create Account' : 'Sign In'}</Text>
                                        <ArrowRight size={18} color="#fff" strokeWidth={2.5} />
                                    </>}
                                </TouchableOpacity>
                            </Animated.View>

                            {__DEV__ && (
                                <TouchableOpacity
                                    style={S.demoBtn}
                                    onPress={handleDemoLogin}
                                    disabled={loading}
                                    activeOpacity={0.9}
                                >
                                    <Text style={S.demoBtnText}>Skip login / Use Demo Rider</Text>
                                </TouchableOpacity>
                            )}

                            <View style={S.emailActions}>
                                <TouchableOpacity onPress={() => { setIsSignUp(p => !p); setError(''); }}>
                                    <Text style={S.actionText}>
                                        {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Register"}
                                    </Text>
                                </TouchableOpacity>
                                {!isSignUp && (
                                    <TouchableOpacity onPress={handleForgotPassword}>
                                        <Text style={[S.actionText, { color: '#94a3b8' }]}>Forgot password?</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </>
                    )}

                    {/* Trust badge */}
                    <View style={S.trust}>
                        <ShieldCheck size={14} color={GREEN} strokeWidth={2} />
                        <Text style={S.trustText}>{t('secure_auth')}</Text>
                    </View>
                </View>

                {/* Benefits Row */}
                <View style={S.benefitsRow}>
                    {[
                        { emoji: '💰', label: t('earn_daily') },
                        { emoji: '⚡', label: t('fast_payouts') },
                        { emoji: '🌟', label: t('bonuses') },
                    ].map((b, i) => (
                        <View key={i} style={S.benefit}>
                            <Text style={S.benefitEmoji}>{b.emoji}</Text>
                            <Text style={S.benefitLabel}>{b.label}</Text>
                        </View>
                    ))}
                </View>

                <Text style={S.footerText}>
                    {t('by_continuing')}{' '}
                    <Text style={S.footerLink}>{t('terms_service')}</Text> &{' '}
                    <Text style={S.footerLink}>{t('privacy_policy')}</Text>
                </Text>

            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    scroll: { padding: 24, paddingTop: Platform.OS === 'ios' ? 70 : 50, paddingBottom: 40 },

    /* Brand */
    brand: { alignItems: 'center', marginBottom: 24 },
    brandCircle: {
        width: 120, height: 120, borderRadius: 60,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center', alignItems: 'center', marginBottom: 16,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2, shadowRadius: 20, elevation: 8,
    },
    brandLogo: { width: 92, height: 92, borderRadius: 46 },
    brandName: { fontSize: 28, fontWeight: '900', color: DARK, letterSpacing: -0.5, marginBottom: 4 },
    brandTagline: { fontSize: 14, color: '#64748b', fontWeight: '600' },

    /* Switcher */
    switcher: {
        flexDirection: 'row',
        backgroundColor: '#e8f5ea',
        borderRadius: 16,
        padding: 4,
        marginBottom: 16,
        position: 'relative',
        height: 48,
    },
    switchIndicator: {
        position: 'absolute',
        width: '47%',
        top: 4, bottom: 4,
        backgroundColor: GREEN,
        borderRadius: 13,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    switchTab: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', gap: 6, zIndex: 1,
    },
    switchLabel: { fontSize: 13, fontWeight: '700', color: '#64748b' },
    switchLabelActive: { color: '#fff' },

    /* Card */
    card: {
        backgroundColor: '#fff', borderRadius: 28, padding: 24,
        marginBottom: 24, overflow: 'hidden',
        shadowColor: DARK, shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1, shadowRadius: 20, elevation: 8,
    },
    cardAccent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: GREEN },
    cardTitle: { fontSize: 22, fontWeight: '900', color: DARK, marginBottom: 6 },
    cardSub: { fontSize: 13, color: '#64748b', fontWeight: '500', marginBottom: 24, lineHeight: 20 },

    /* Input */
    inputWrap: {
        backgroundColor: '#f8fafc', borderRadius: 18,
        borderWidth: 1.5, borderColor: '#e2e8f0', marginBottom: 14, overflow: 'hidden',
        flexDirection: 'row', alignItems: 'center',
    },
    phonePrefix: { paddingLeft: 20, paddingRight: 10, borderRightWidth: 1, borderRightColor: '#e2e8f0', justifyContent: 'center' },
    prefixText: { fontSize: 16, fontWeight: '700', color: DARK },
    inputIcon: { paddingHorizontal: 16, justifyContent: 'center' },
    eyeBtn: { paddingHorizontal: 16, justifyContent: 'center' },
    input: { paddingHorizontal: 20, paddingVertical: 14, fontSize: 16, fontWeight: '700', color: DARK },

    /* Button */
    mainBtn: {
        backgroundColor: GREEN, borderRadius: 20, height: 60,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        shadowColor: GREEN, shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4, shadowRadius: 14, elevation: 10,
        marginVertical: 10, gap: 8,
    },
    disabledBtn: { opacity: 0.6, backgroundColor: '#94a3b8' },
    btnText: { fontSize: 17, fontWeight: '900', color: '#fff' },
    demoBtn: {
        backgroundColor: '#F0FDF4',
        borderColor: '#BBF7D0',
        borderWidth: 1,
        borderRadius: 18,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
        marginBottom: 6,
    },
    demoBtnText: { fontSize: 14, fontWeight: '900', color: GREEN },

    /* OTP / Email Actions */
    otpActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingHorizontal: 4 },
    emailActions: { gap: 8, marginTop: 4, paddingHorizontal: 4 },
    actionBtn: { paddingVertical: 8 },
    disabledAction: { opacity: 0.6 },
    actionText: { fontSize: 13, color: GREEN, fontWeight: '700' },

    /* Trust */
    trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
    trustText: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },

    /* Benefits */
    benefitsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    benefit: {
        flex: 1, backgroundColor: '#fff', borderRadius: 18,
        padding: 16, alignItems: 'center', gap: 6,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    },
    benefitEmoji: { fontSize: 24 },
    benefitLabel: { fontSize: 11, fontWeight: '800', color: '#475569' },

    /* Footer */
    footerText: { textAlign: 'center', fontSize: 12, color: '#94a3b8', lineHeight: 18 },
    footerLink: { color: GREEN, fontWeight: '800' },

    /* Error */
    errorBox: {
        backgroundColor: '#fef2f2', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
        borderWidth: 1, borderColor: '#fecaca', marginBottom: 12,
    },
    errorText: { fontSize: 13, fontWeight: '700', color: '#dc2626' },
});
