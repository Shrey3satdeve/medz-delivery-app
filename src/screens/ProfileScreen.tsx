import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Switch,
    TextInput, Alert, ScrollView, Platform
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import {
    User, Phone, Truck, ShieldCheck, ChevronRight,
    LogOut, Star, Edit3, Camera, Bell, HelpCircle, ChevronLeft, Wallet, MapPin, Clock3
} from 'lucide-react-native';
import { useLanguage } from '../services/LanguageContext';
import { PartnerProfile, subscribeToPartnerProfile, syncPartnerDutyState, updatePartnerProfile } from '../services/PartnerService';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

const emptyDraft = {
    name: '',
    phone: '',
    vehicle: '',
    vehicleType: '',
    licenseNumber: '',
    profilePhotoUrl: '',
    dob: '',
    emergencyContact: '',
    address: '',
    city: '',
    zone: '',
    language: '',
    shiftPreference: '',
    upiId: '',
    bankAccountHolder: '',
    bankAccountNumber: '',
    bankIfsc: '',
    nomineeName: '',
    vehicleRcNumber: '',
    insuranceExpiry: '',
    pucExpiry: '',
};

type Draft = typeof emptyDraft;

export const ProfileScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [isEditing, setIsEditing] = useState(false);
    const [isOnline, setIsOnline] = useState(true);
    const [kycStatus, setKycStatus] = useState<PartnerProfile['kycStatus']>('not_submitted');
    const [partnerStatus, setPartnerStatus] = useState<string>('pending');
    const [profile, setProfile] = useState<Draft>(emptyDraft);
    const [rating, setRating] = useState(0);

    useEffect(() => {
        const user = auth().currentUser;
        if (!user) return;

        const unsub = subscribeToPartnerProfile(user.uid, doc => {
            if (!doc) return;
            setProfile({
                name: doc.name || '',
                phone: doc.phone || user.phoneNumber || '',
                vehicle: doc.vehicleNumber || '',
                vehicleType: doc.vehicleType || '',
                licenseNumber: doc.licenseNumber || '',
                profilePhotoUrl: doc.profilePhotoUrl || '',
                dob: doc.dob || '',
                emergencyContact: doc.emergencyContact || '',
                address: doc.address || '',
                city: doc.city || '',
                zone: doc.zone || '',
                language: doc.language || '',
                shiftPreference: doc.shiftPreference || '',
                upiId: doc.upiId || '',
                bankAccountHolder: doc.bankAccountHolder || '',
                bankAccountNumber: doc.bankAccountNumber || '',
                bankIfsc: doc.bankIfsc || '',
                nomineeName: doc.nomineeName || '',
                vehicleRcNumber: doc.vehicleRcNumber || '',
                insuranceExpiry: doc.insuranceExpiry || '',
                pucExpiry: doc.pucExpiry || '',
            });
            setRating(doc.rating || 0);
            setKycStatus(doc.kycStatus || 'not_submitted');
            setPartnerStatus(doc.status || 'pending');
            setIsOnline(doc.isOnline === true);
        });

        return () => unsub();
    }, []);

    const saveProfile = async () => {
        const user = auth().currentUser;
        if (!user) return;
        try {
            await updatePartnerProfile(user.uid, {
                name: profile.name,
                phone: profile.phone,
                vehicleNumber: profile.vehicle,
                vehicleType: profile.vehicleType,
                licenseNumber: profile.licenseNumber,
                profilePhotoUrl: profile.profilePhotoUrl,
                dob: profile.dob,
                emergencyContact: profile.emergencyContact,
                address: profile.address,
                city: profile.city,
                zone: profile.zone,
                language: profile.language,
                shiftPreference: profile.shiftPreference,
                upiId: profile.upiId,
                bankAccountHolder: profile.bankAccountHolder,
                bankAccountNumber: profile.bankAccountNumber,
                bankIfsc: profile.bankIfsc,
                nomineeName: profile.nomineeName,
                vehicleRcNumber: profile.vehicleRcNumber,
                insuranceExpiry: profile.insuranceExpiry,
                pucExpiry: profile.pucExpiry,
            });
            setIsEditing(false);
            Alert.alert(t('saved'), t('profile_updated'));
        } catch {
            Alert.alert(t('error'), t('update_failed'));
        }
    };

    const handleDutyToggle = async (next: boolean) => {
        const user = auth().currentUser;
        if (!user) return;
        setIsOnline(next);
        try {
            await syncPartnerDutyState(user.uid, {
                isOnline: next,
                dutyMode: next ? 'available' : 'offline',
            });
        } catch {
            setIsOnline(!next);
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

    const Field = ({ label, value, onChangeText, placeholder, keyboardType = 'default', autoCapitalize = 'sentences' }: any) => (
        <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>{label}</Text>
            <TextInput
                style={S.fieldInput}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#94a3b8"
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
            />
        </View>
    );

    const initial = profile.name?.charAt(0)?.toUpperCase() || 'D';
    const profileReady = Boolean(profile.vehicle && profile.vehicleType && profile.licenseNumber);

    return (
        <View style={S.root}>
            <View style={S.header}>
                <View style={S.headerArc} />
                <View style={S.headerNav}>
                    <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                        <ChevronLeft size={24} color="#fff" strokeWidth={2.5} />
                    </TouchableOpacity>
                    <Text style={S.headerTitle}>{t('profile')}</Text>
                    <TouchableOpacity
                        style={[S.editBtn, isEditing && { backgroundColor: GREEN }]}
                        onPress={() => (isEditing ? saveProfile() : setIsEditing(true))}
                    >
                        <Edit3 size={16} color="#fff" strokeWidth={2} />
                    </TouchableOpacity>
                </View>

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
                            <Text style={S.vehicleBadgeText}>{profile.vehicleType || 'Partner'}</Text>
                        </View>
                        <View style={S.ratingBadge}>
                            <Star size={11} color={DARK} fill={DARK} strokeWidth={0} />
                            <Text style={S.ratingText}>{rating ? `${rating}★` : '—'}</Text>
                        </View>
                        <View style={S.ratingBadge}>
                            <ShieldCheck size={11} color={DARK} strokeWidth={2} />
                            <Text style={S.ratingText}>{kycStatus === 'verified' ? 'Verified' : 'KYC'}</Text>
                        </View>
                    </View>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scroll}>
                <View style={S.dutyCard}>
                    <View style={[S.dutyDot, { backgroundColor: isOnline ? '#4ade80' : '#94a3b8' }]} />
                    <View style={{ flex: 1 }}>
                        <Text style={S.dutyTitle}>{isOnline ? t('on_duty') : t('off_duty')}</Text>
                        <Text style={S.dutySub}>{isOnline ? 'Backend synced and ready for requests' : 'Duty paused on backend'}</Text>
                    </View>
                    <Switch
                        value={isOnline}
                        onValueChange={handleDutyToggle}
                        trackColor={{ false: '#e2e8f0', true: GREEN + '60' }}
                        thumbColor={isOnline ? GREEN : '#94a3b8'}
                    />
                </View>

                <View style={S.summaryRow}>
                    <View style={S.summaryCard}>
                        <Wallet size={18} color={GREEN} />
                        <Text style={S.summaryValue}>{partnerStatus === 'approved' ? 'Active' : 'Pending'}</Text>
                        <Text style={S.summaryLabel}>Account</Text>
                    </View>
                    <View style={S.summaryCard}>
                        <MapPin size={18} color={GREEN} />
                        <Text style={S.summaryValue}>{profile.zone || '—'}</Text>
                        <Text style={S.summaryLabel}>Zone</Text>
                    </View>
                    <View style={S.summaryCard}>
                        <Clock3 size={18} color={GREEN} />
                        <Text style={S.summaryValue}>{profile.shiftPreference || 'Flexible'}</Text>
                        <Text style={S.summaryLabel}>Shift</Text>
                    </View>
                </View>

                <Text style={S.sectionTitle}>{t('account_info')}</Text>
                <View style={S.card}>
                    {isEditing ? (
                        <>
                            <Field label={t('full_name')} value={profile.name} onChangeText={(text: string) => setProfile(p => ({ ...p, name: text }))} placeholder={t('full_name_placeholder')} />
                            <Field label={t('phone')} value={profile.phone} onChangeText={(text: string) => setProfile(p => ({ ...p, phone: text }))} placeholder="+91..." keyboardType="phone-pad" />
                            <Field label={t('vehicle_number')} value={profile.vehicle} onChangeText={(text: string) => setProfile(p => ({ ...p, vehicle: text.toUpperCase() }))} placeholder={t('vehicle_num_placeholder')} autoCapitalize="characters" />
                            <Field label={t('vehicle')} value={profile.vehicleType} onChangeText={(text: string) => setProfile(p => ({ ...p, vehicleType: text }))} placeholder="Bike / EV / Cycle" />
                            <Field label={t('driving_license')} value={profile.licenseNumber} onChangeText={(text: string) => setProfile(p => ({ ...p, licenseNumber: text.toUpperCase() }))} placeholder={t('dl_placeholder')} autoCapitalize="characters" />
                            <Field label="Date of birth" value={profile.dob} onChangeText={(text: string) => setProfile(p => ({ ...p, dob: text }))} placeholder="YYYY-MM-DD" />
                            <Field label="Emergency contact" value={profile.emergencyContact} onChangeText={(text: string) => setProfile(p => ({ ...p, emergencyContact: text }))} placeholder="Name + phone" keyboardType="phone-pad" />
                            <Field label="Address" value={profile.address} onChangeText={(text: string) => setProfile(p => ({ ...p, address: text }))} placeholder="Home address" />
                            <Field label="City" value={profile.city} onChangeText={(text: string) => setProfile(p => ({ ...p, city: text }))} placeholder="City / hub" />
                            <Field label="Zone" value={profile.zone} onChangeText={(text: string) => setProfile(p => ({ ...p, zone: text }))} placeholder="Preferred zone" />
                            <Field label="Language" value={profile.language} onChangeText={(text: string) => setProfile(p => ({ ...p, language: text }))} placeholder="English / Hindi / ..."/>
                            <Field label="Shift preference" value={profile.shiftPreference} onChangeText={(text: string) => setProfile(p => ({ ...p, shiftPreference: text }))} placeholder="Morning / Evening / Night" />
                            <Field label="UPI ID" value={profile.upiId} onChangeText={(text: string) => setProfile(p => ({ ...p, upiId: text }))} placeholder="yourname@upi" autoCapitalize="none" />
                            <Field label="Bank holder name" value={profile.bankAccountHolder} onChangeText={(text: string) => setProfile(p => ({ ...p, bankAccountHolder: text }))} placeholder="Account holder" />
                            <Field label="Bank account number" value={profile.bankAccountNumber} onChangeText={(text: string) => setProfile(p => ({ ...p, bankAccountNumber: text }))} placeholder="Account number" keyboardType="number-pad" />
                            <Field label="IFSC" value={profile.bankIfsc} onChangeText={(text: string) => setProfile(p => ({ ...p, bankIfsc: text.toUpperCase() }))} placeholder="SBIN0001234" autoCapitalize="characters" />
                            <Field label="Nominee name" value={profile.nomineeName} onChangeText={(text: string) => setProfile(p => ({ ...p, nomineeName: text }))} placeholder="Nominee" />
                            <Field label="Vehicle RC" value={profile.vehicleRcNumber} onChangeText={(text: string) => setProfile(p => ({ ...p, vehicleRcNumber: text }))} placeholder="RC number" autoCapitalize="characters" />
                            <Field label="Insurance expiry" value={profile.insuranceExpiry} onChangeText={(text: string) => setProfile(p => ({ ...p, insuranceExpiry: text }))} placeholder="YYYY-MM-DD" />
                            <Field label="PUC expiry" value={profile.pucExpiry} onChangeText={(text: string) => setProfile(p => ({ ...p, pucExpiry: text }))} placeholder="YYYY-MM-DD" />
                            <Field label="Photo URL" value={profile.profilePhotoUrl} onChangeText={(text: string) => setProfile(p => ({ ...p, profilePhotoUrl: text }))} placeholder="Image link" autoCapitalize="none" />

                            <TouchableOpacity style={S.saveBtn} onPress={saveProfile}>
                                <Text style={S.saveBtnText}>{t('save_changes')}</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <MenuItem icon={<User size={18} color={GREEN} strokeWidth={2} />} label={t('full_name')} value={profile.name || t('set_name')} />
                            <Divider />
                            <MenuItem icon={<Phone size={18} color={GREEN} strokeWidth={2} />} label={t('phone')} value={profile.phone || '—'} showArrow={false} />
                            <Divider />
                            <MenuItem icon={<Truck size={18} color={GREEN} strokeWidth={2} />} label={t('vehicle')} value={`${profile.vehicleType || '—'} • ${profile.vehicle || t('not_set')}`} />
                            <Divider />
                            <MenuItem icon={<ShieldCheck size={18} color={GREEN} strokeWidth={2} />} label={t('verification')} value={kycStatus || 'not_submitted'} />
                            <Divider />
                            <MenuItem icon={<Wallet size={18} color={GREEN} strokeWidth={2} />} label="Payout" value={profile.upiId || profile.bankAccountNumber || 'Add payout method'} />
                        </>
                    )}
                </View>

                <Text style={S.sectionTitle}>{t('verification')}</Text>
                <TouchableOpacity style={S.kycCard} onPress={() => navigation.navigate('KYCVerification')}>
                    <View style={S.kycIcon}>
                        <ShieldCheck size={22} color={kycStatus === 'verified' ? GREEN : '#f59e0b'} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={S.kycTitle}>{t('kyc_verification_title')}</Text>
                        <Text style={S.kycSub}>
                            {kycStatus === 'verified'
                                ? t('verified_digilocker')
                                : kycStatus === 'under_review' || kycStatus === 'submitted'
                                    ? t('under_review')
                                    : t('tap_to_submit')}
                        </Text>
                    </View>
                    <View style={[S.verifiedBadge, {
                        backgroundColor:
                            kycStatus === 'verified' ? '#f0fdf4' :
                                kycStatus === 'under_review' || kycStatus === 'submitted' ? '#fffbeb' : '#fef2f2',
                        borderColor:
                            kycStatus === 'verified' ? '#bbf7d0' :
                                kycStatus === 'under_review' || kycStatus === 'submitted' ? '#fde68a' : '#fecaca',
                    }]}>
                        <Text style={[S.verifiedText, {
                            color:
                                kycStatus === 'verified' ? GREEN :
                                    kycStatus === 'under_review' || kycStatus === 'submitted' ? '#d97706' : '#dc2626',
                        }]}>
                            {kycStatus === 'verified'
                                ? t('done_badge')
                                : kycStatus === 'under_review' || kycStatus === 'submitted'
                                    ? t('review_badge')
                                    : t('pending_badge')}
                        </Text>
                    </View>
                </TouchableOpacity>

                <Text style={S.sectionTitle}>{t('more')}</Text>
                <View style={S.menuCard}>
                    <MenuItem icon={<Bell size={18} color="#6366f1" strokeWidth={2} />} label={t('notifications')} value={t('notif_desc')} />
                    <Divider />
                    <MenuItem icon={<HelpCircle size={18} color="#0ea5e9" strokeWidth={2} />} label={t('help_support')} value={t('help_desc')} />
                </View>

                <TouchableOpacity style={S.logoutBtn} onPress={handleLogout}>
                    <LogOut size={18} color="#dc2626" strokeWidth={2} />
                    <Text style={S.logoutText}>{t('logout')}</Text>
                </TouchableOpacity>

                <Text style={S.version}>Medz Delivery Partner · v1.1.0</Text>
                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );

    function MenuItem({ icon, label, value, onPress, showArrow = true }: any) {
        return (
            <TouchableOpacity style={S.menuItem} onPress={onPress}>
                <View style={S.menuIcon}>{icon}</View>
                <View style={S.menuBody}>
                    <Text style={S.menuLabel}>{label}</Text>
                    <Text style={S.menuValue} numberOfLines={1}>{value}</Text>
                </View>
                {showArrow && <ChevronRight size={16} color="#cbd5e1" strokeWidth={2} />}
            </TouchableOpacity>
        );
    }

    function Divider() {
        return <View style={S.menuDivider} />;
    }
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 48 : 36,
        paddingHorizontal: 20,
        paddingBottom: 24,
        borderBottomLeftRadius: 36,
        borderBottomRightRadius: 36,
        overflow: 'hidden',
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.45,
        shadowRadius: 22,
        elevation: 18,
    },
    headerArc: {
        position: 'absolute',
        width: 250,
        height: 250,
        borderRadius: 125,
        backgroundColor: GREEN + '14',
        bottom: -80,
        right: -50,
    },
    headerNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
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
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
    editBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    avatarSection: { alignItems: 'center' },
    avatarRing: {
        width: 92,
        height: 92,
        borderRadius: 46,
        borderWidth: 2.5,
        borderColor: GREEN + '80',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
        position: 'relative',
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: GREEN,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: { fontSize: 34, fontWeight: '900', color: '#fff' },
    cameraBtn: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#334155',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: DARK,
    },
    profileName: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 10 },
    badges: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
    vehicleBadge: {
        backgroundColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    vehicleBadgeText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: YELLOW,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    ratingText: { fontSize: 12, fontWeight: '900', color: DARK },
    scroll: { padding: 20 },
    dutyCard: {
        backgroundColor: '#fff',
        borderRadius: 22,
        padding: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    dutyDot: { width: 12, height: 12, borderRadius: 6 },
    dutyTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
    dutySub: { fontSize: 12, color: '#64748b', fontWeight: '500', marginTop: 1 },
    summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    summaryCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 14,
        gap: 6,
        alignItems: 'flex-start',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    summaryValue: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
    summaryLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' },
    sectionTitle: { fontSize: 13, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
    card: {
        backgroundColor: '#fff',
        borderRadius: 22,
        padding: 4,
        marginBottom: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    fieldWrap: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
    fieldLabel: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 6 },
    fieldInput: {
        backgroundColor: '#f8fafc',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#e2e8f0',
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        fontWeight: '700',
        color: '#0f172a',
    },
    menuCard: {
        backgroundColor: '#fff',
        borderRadius: 22,
        overflow: 'hidden',
        marginBottom: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
    menuDivider: { height: 1, backgroundColor: '#f1f5f9', marginLeft: 60 },
    menuIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuBody: { flex: 1 },
    menuLabel: { fontSize: 11, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 2 },
    menuValue: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
    saveBtn: {
        backgroundColor: GREEN,
        borderRadius: 16,
        paddingVertical: 14,
        alignItems: 'center',
        margin: 16,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
        elevation: 6,
    },
    saveBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
    kycCard: {
        backgroundColor: '#fff',
        borderRadius: 22,
        padding: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginBottom: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    kycIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    kycTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 2 },
    kycSub: { fontSize: 12, color: GREEN, fontWeight: '600' },
    verifiedBadge: {
        backgroundColor: '#f0fdf4',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#bbf7d0',
    },
    verifiedText: { fontSize: 11, fontWeight: '900', color: GREEN },
    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: '#fff',
        borderRadius: 22,
        paddingVertical: 17,
        marginTop: 16,
        borderWidth: 1.5,
        borderColor: '#fecaca',
        shadowColor: '#dc2626',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
    },
    logoutText: { fontSize: 15, fontWeight: '900', color: '#dc2626' },
    version: { textAlign: 'center', fontSize: 12, color: '#94a3b8', fontWeight: '600', marginTop: 20 },
});
