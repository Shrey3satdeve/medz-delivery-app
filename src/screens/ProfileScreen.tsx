import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Switch,
    TextInput, Alert, ScrollView, Platform
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import {
    User, Phone, Truck, ShieldCheck, ChevronRight,
    LogOut, Star, Edit3, Camera, Bell, HelpCircle, ChevronLeft
} from 'lucide-react-native';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';
import { useLanguage } from '../services/LanguageContext';

export const ProfileScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [isEditing, setIsEditing] = useState(false);
    const [isOnline, setIsOnline] = useState(true);
    const [kycStatus, setKycStatus] = useState<string>('not_submitted');
    const [profile, setProfile] = useState<any>({
        name: '', phone: '', vehicle: '', vehicleType: '', licenseNumber: '', rating: 0,
    });
    const [partnerStatus, setPartnerStatus] = useState<string>('pending');

    useEffect(() => {
        const user = auth().currentUser;
        if (!user) return;
        const unsub = firestore().collection('partners').doc(user.uid).onSnapshot(doc => {
            if (doc.exists) {
                const d = doc.data()!;
                setProfile({
                    name: d.name || '',
                    phone: d.phone || user.phoneNumber || '',
                    vehicle: d.vehicleNumber || '',
                    vehicleType: d.vehicleType || '',
                    licenseNumber: d.licenseNumber || '',
                    rating: d.rating || 0,
                });
                setKycStatus(d.kycStatus || 'not_submitted');
                setPartnerStatus(d.status || 'pending');
                setIsOnline(d.isOnline === true);
            }
        });
        return () => unsub();
    }, []);

    const handleSave = async () => {
        setIsEditing(false);
        const user = auth().currentUser;
        if (!user) return;
        try {
            await firestore().collection('partners').doc(user.uid).update({
                name: profile.name,
                vehicleNumber: profile.vehicle,
            });
            Alert.alert(t('saved'), t('profile_updated'));
        } catch {
            Alert.alert(t('error'), t('update_failed'));
        }
    };

    const handleLogout = () => {
        Alert.alert(t('logout'), t('logout_confirm'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('logout'),
                style: 'destructive',
                onPress: async () => {
                    try {
                        await auth().signOut();
                    } catch (e: any) {
                        if (e.code !== 'auth/no-current-user') {
                            console.log('Logout error:', e);
                        }
                    }
                }
            },
        ]);
    };

    const MenuItem = ({ icon, label, value, onPress, showArrow = true }: any) => (
        <TouchableOpacity style={S.menuItem} onPress={onPress}>
            <View style={S.menuIcon}>{icon}</View>
            <View style={S.menuBody}>
                <Text style={S.menuLabel}>{label}</Text>
                <Text style={S.menuValue} numberOfLines={1}>{value}</Text>
            </View>
            {showArrow && <ChevronRight size={16} color="#cbd5e1" strokeWidth={2} />}
        </TouchableOpacity>
    );

    const initial = profile.name?.charAt(0)?.toUpperCase() || 'D';

    return (
        <View style={S.root}>

            {/* ─── Header ─── */}
            <View style={S.header}>
                <View style={S.headerArc} />
                <View style={S.headerNav}>
                    <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                        <ChevronLeft size={24} color="#fff" strokeWidth={2.5} />
                    </TouchableOpacity>
                    <Text style={S.headerTitle}>{t('profile')}</Text>
                    <TouchableOpacity
                        style={[S.editBtn, isEditing && { backgroundColor: GREEN }]}
                        onPress={() => isEditing ? handleSave() : setIsEditing(true)}
                    >
                        <Edit3 size={16} color={isEditing ? '#fff' : '#fff'} strokeWidth={2} />
                    </TouchableOpacity>
                </View>

                {/* Avatar section (inside header) */}
                <View style={S.avatarSection}>
                    <View style={S.avatarRing}>
                        <View style={S.avatar}>
                            <Text style={S.avatarText}>{initial}</Text>
                        </View>
                        <TouchableOpacity style={S.cameraBtn}>
                            <Camera size={12} color="#fff" strokeWidth={2} />
                        </TouchableOpacity>
                    </View>
                    <Text style={S.profileName}>{profile.name || t('medz_driver')}</Text>
                    <View style={S.badges}>
                        <View style={S.vehicleBadge}>
                            <Text style={S.vehicleBadgeText}>{profile.vehicleType || t('medz_driver')}</Text>
                        </View>
                        <View style={S.ratingBadge}>
                            <Star size={11} color={DARK} fill={DARK} strokeWidth={0} />
                            <Text style={S.ratingText}>{profile.rating ? `${profile.rating}★` : '—'}</Text>
                        </View>
                    </View>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scroll}>

                {/* ─── DUTY STATUS ─── */}
                <View style={S.dutyCard}>
                    <View style={[S.dutyDot, { backgroundColor: isOnline ? '#4ade80' : '#94a3b8' }]} />
                    <View style={{ flex: 1 }}>
                        <Text style={S.dutyTitle}>{isOnline ? t('on_duty') : t('off_duty')}</Text>
                        <Text style={S.dutySub}>{isOnline ? t('receiving_orders') : t('toggle_online')}</Text>
                    </View>
                    <Switch
                        value={isOnline}
                        onValueChange={setIsOnline}
                        trackColor={{ false: '#e2e8f0', true: GREEN + '60' }}
                        thumbColor={isOnline ? GREEN : '#94a3b8'}
                    />
                </View>

                {/* ─── ACCOUNT ─── */}
                <Text style={S.sectionTitle}>{t('account_info')}</Text>
                {isEditing ? (
                    <View style={S.editCard}>
                        <Text style={S.inputLabel}>{t('full_name')}</Text>
                        <TextInput
                            style={S.input}
                            value={profile.name}
                            onChangeText={t => setProfile((p: any) => ({ ...p, name: t }))}
                            placeholder={t('full_name_placeholder')}
                            placeholderTextColor="#94a3b8"
                        />
                        <Text style={S.inputLabel}>{t('vehicle_number')}</Text>
                        <TextInput
                            style={S.input}
                            value={profile.vehicle}
                            onChangeText={t => setProfile((p: any) => ({ ...p, vehicle: t }))}
                            placeholder={t('vehicle_num_placeholder')}
                            placeholderTextColor="#94a3b8"
                        />
                        <TouchableOpacity style={S.saveBtn} onPress={handleSave}>
                            <Text style={S.saveBtnText}>{t('save_changes')}</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={S.menuCard}>
                        <MenuItem
                            icon={<User size={18} color={GREEN} strokeWidth={2} />}
                            label={t('full_name')}
                            value={profile.name || t('set_name')}
                        />
                        <View style={S.menuDivider} />
                        <MenuItem
                            icon={<Phone size={18} color={GREEN} strokeWidth={2} />}
                            label={t('phone')}
                            value={profile.phone}
                            showArrow={false}
                        />
                        <View style={S.menuDivider} />
                        <MenuItem
                            icon={<Truck size={18} color={GREEN} strokeWidth={2} />}
                            label={t('vehicle')}
                            value={`${profile.vehicleType} • ${profile.vehicle || t('not_set')}`}
                        />
                    </View>
                )}

                {/* ─── KYC ─── */}
                <Text style={S.sectionTitle}>{t('verification')}</Text>
                <TouchableOpacity style={S.kycCard} onPress={() => navigation.navigate('KYCVerification')}>
                    <View style={S.kycIcon}>
                        <ShieldCheck size={22} color={
                            kycStatus === 'verified' ? GREEN :
                                kycStatus === 'submitted' ? '#f59e0b' : '#ef4444'
                        } strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={S.kycTitle}>{t('kyc_verification_title')}</Text>
                        <Text style={S.kycSub}>
                            {kycStatus === 'verified' ? t('verified_digilocker') :
                                kycStatus === 'submitted' ? t('under_review') :
                                    t('tap_to_submit')}
                        </Text>
                    </View>
                    <View style={[S.verifiedBadge, {
                        backgroundColor:
                            kycStatus === 'verified' ? '#f0fdf4' :
                                kycStatus === 'submitted' ? '#fffbeb' : '#fef2f2',
                        borderColor:
                            kycStatus === 'verified' ? '#bbf7d0' :
                                kycStatus === 'submitted' ? '#fde68a' : '#fecaca',
                    }]}>
                        <Text style={[S.verifiedText, {
                            color:
                                kycStatus === 'verified' ? GREEN :
                                    kycStatus === 'submitted' ? '#d97706' : '#dc2626',
                        }]}>
                            {kycStatus === 'verified' ? t('done_badge') :
                                kycStatus === 'submitted' ? t('review_badge') : t('pending_badge')}
                        </Text>
                    </View>
                </TouchableOpacity>

                {/* ─── MORE ─── */}
                <Text style={S.sectionTitle}>{t('more')}</Text>
                <View style={S.menuCard}>
                    <MenuItem
                        icon={<Bell size={18} color="#6366f1" strokeWidth={2} />}
                        label={t('notifications')}
                        value={t('notif_desc')}
                    />
                    <View style={S.menuDivider} />
                    <MenuItem
                        icon={<HelpCircle size={18} color="#0ea5e9" strokeWidth={2} />}
                        label={t('help_support')}
                        value={t('help_desc')}
                    />
                </View>

                {/* ─── LOGOUT ─── */}
                <TouchableOpacity style={S.logoutBtn} onPress={handleLogout}>
                    <LogOut size={18} color="#dc2626" strokeWidth={2} />
                    <Text style={S.logoutText}>{t('logout')}</Text>
                </TouchableOpacity>

                <Text style={S.version}>Medz Delivery Partner · v1.0.2</Text>
                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },

    /* Header */
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 48 : 36,
        paddingHorizontal: 20, paddingBottom: 24,
        borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
        overflow: 'hidden',
        shadowColor: DARK, shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.45, shadowRadius: 22, elevation: 18,
    },
    headerArc: {
        position: 'absolute', width: 250, height: 250, borderRadius: 125,
        backgroundColor: GREEN + '14', bottom: -80, right: -50,
    },
    headerNav: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: 28,
    },
    backBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
    editBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },

    /* Avatar */
    avatarSection: { alignItems: 'center' },
    avatarRing: {
        width: 92, height: 92, borderRadius: 46,
        borderWidth: 2.5, borderColor: GREEN + '80',
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 14, position: 'relative',
    },
    avatar: {
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: GREEN,
        justifyContent: 'center', alignItems: 'center',
    },
    avatarText: { fontSize: 34, fontWeight: '900', color: '#fff' },
    cameraBtn: {
        position: 'absolute', bottom: 0, right: 0,
        width: 26, height: 26, borderRadius: 13,
        backgroundColor: '#334155',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: DARK,
    },
    profileName: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 10 },
    badges: { flexDirection: 'row', gap: 10 },
    vehicleBadge: {
        backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12,
    },
    vehicleBadgeText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
    ratingBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: YELLOW, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    },
    ratingText: { fontSize: 12, fontWeight: '900', color: DARK },

    /* Scroll */
    scroll: { padding: 20 },
    sectionTitle: { fontSize: 13, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 10, marginTop: 12, marginLeft: 4 },

    /* Duty */
    dutyCard: {
        backgroundColor: '#fff', borderRadius: 22, padding: 18,
        flexDirection: 'row', alignItems: 'center', gap: 14,
        marginBottom: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    dutyDot: { width: 12, height: 12, borderRadius: 6 },
    dutyTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
    dutySub: { fontSize: 12, color: '#64748b', fontWeight: '500', marginTop: 1 },

    /* Menu */
    menuCard: {
        backgroundColor: '#fff', borderRadius: 22, overflow: 'hidden',
        marginBottom: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
    menuDivider: { height: 1, backgroundColor: '#f1f5f9', marginLeft: 60 },
    menuIcon: {
        width: 38, height: 38, borderRadius: 12,
        backgroundColor: '#f0fdf4', justifyContent: 'center', alignItems: 'center',
    },
    menuBody: { flex: 1 },
    menuLabel: { fontSize: 11, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 2 },
    menuValue: { fontSize: 14, fontWeight: '700', color: '#0f172a' },

    /* Edit */
    editCard: {
        backgroundColor: '#fff', borderRadius: 22, padding: 20,
        marginBottom: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    inputLabel: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 6, marginTop: 12 },
    input: {
        backgroundColor: '#f8fafc', borderRadius: 14, borderWidth: 1.5, borderColor: '#e2e8f0',
        paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, fontWeight: '700', color: '#0f172a',
    },
    saveBtn: {
        backgroundColor: GREEN, borderRadius: 16, paddingVertical: 14,
        alignItems: 'center', marginTop: 20,
        shadowColor: GREEN, shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
    },
    saveBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },

    /* KYC */
    kycCard: {
        backgroundColor: '#fff', borderRadius: 22, padding: 18,
        flexDirection: 'row', alignItems: 'center', gap: 14,
        marginBottom: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    kycIcon: {
        width: 50, height: 50, borderRadius: 25,
        backgroundColor: '#f0fdf4', justifyContent: 'center', alignItems: 'center',
    },
    kycTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 2 },
    kycSub: { fontSize: 12, color: GREEN, fontWeight: '600' },
    verifiedBadge: {
        backgroundColor: '#f0fdf4', paddingHorizontal: 10, paddingVertical: 5,
        borderRadius: 10, borderWidth: 1, borderColor: '#bbf7d0',
    },
    verifiedText: { fontSize: 11, fontWeight: '900', color: GREEN },

    /* Logout */
    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: '#fff', borderRadius: 22, paddingVertical: 17,
        marginTop: 16,
        borderWidth: 1.5, borderColor: '#fecaca',
        shadowColor: '#dc2626', shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
    },
    logoutText: { fontSize: 15, fontWeight: '900', color: '#dc2626' },
    version: { textAlign: 'center', fontSize: 12, color: '#94a3b8', fontWeight: '600', marginTop: 20 },
});
