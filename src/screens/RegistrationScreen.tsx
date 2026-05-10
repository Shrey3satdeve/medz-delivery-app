import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { useLanguage } from '../services/LanguageContext';
import { registerPartnerOnServer } from '../services/ProductionApi';
import { Feather } from '@expo/vector-icons';
import { Truck, CreditCard, User, ChevronRight, Phone, MapPin, Clock3, Wallet } from 'lucide-react-native';

export const RegistrationScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [loading, setLoading] = useState(false);

    const [name, setName] = useState('');
    const [vehicleNumber, setVehicleNumber] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');
    const [dob, setDob] = useState('');
    const [emergencyContact, setEmergencyContact] = useState('');
    const [city, setCity] = useState('');
    const [zone, setZone] = useState('');
    const [shiftPreference, setShiftPreference] = useState('');
    const [upiId, setUpiId] = useState('');
    const [acceptedTerms, setAcceptedTerms] = useState(false);

    const demoPartnerData = {
        name: 'Demo Rider',
        vehicleNumber: 'MH12AB1234',
        licenseNumber: 'DL0420110001234',
        dob: '1995-08-17',
        emergencyContact: '9876543210',
        city: 'Mumbai',
        zone: 'Andheri',
        shiftPreference: 'Flexible',
        upiId: 'demo@upi',
    };

    const handleRegister = async () => {
        if (!name || !vehicleNumber || !licenseNumber || !emergencyContact || !city) {
            Alert.alert(t('error'), t('help_us_setup'));
            return;
        }

        if (!acceptedTerms) {
            Alert.alert(t('error'), t('i_agree_to') + ' ' + t('terms_conditions'));
            return;
        }

        setLoading(true);
        try {
            const user = auth().currentUser;
            if (!user) {
                Alert.alert('Error', 'User session not found.');
                return;
            }

            await registerPartnerOnServer({
                name,
                phone: user.phoneNumber || user.email || 'not-provided',
                vehicleNumber,
                licenseNumber,
                dob,
                emergencyContact,
                city,
                zone,
                shift: shiftPreference,
                upiId,
                vehicleType: 'pending_selection',
            });

            navigation.replace('VehicleSelection');
        } catch (error: any) {
            Alert.alert('Registration Failed', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDemoRiderAccess = async () => {
        if (!__DEV__) {
            Alert.alert('Unavailable', 'Demo rider access is disabled in production builds.');
            return;
        }
        setLoading(true);
        try {
            const user = auth().currentUser ?? (await auth().signInAnonymously()).user;
            if (!user) {
                Alert.alert('Error', 'Unable to create demo session.');
                return;
            }

            await firestore().collection('partners').doc(user.uid).set({
                ...demoPartnerData,
                phone: user.phoneNumber ?? '0000000000',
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
        } catch (error: any) {
            Alert.alert('Demo Access Failed', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{t('step_2_2')}</Text>
                </View>
                <Text style={styles.title}>{t('partner_details')}</Text>
                <Text style={styles.subtitle}>Set up the rider profile, payout route, and preferred working zone.</Text>
            </View>

            <View style={styles.card}>
                <Input label={t('full_name')} icon={<User size={14} color={theme.colors.textSecondary} />} value={name} onChangeText={setName} placeholder={t('full_name_placeholder')} />
                <Input label={t('vehicle_number')} icon={<Truck size={14} color={theme.colors.textSecondary} />} value={vehicleNumber} onChangeText={(text: string) => setVehicleNumber(text.toUpperCase())} placeholder={t('vehicle_num_placeholder')} autoCapitalize="characters" />
                <Input label={t('driving_license')} icon={<CreditCard size={14} color={theme.colors.textSecondary} />} value={licenseNumber} onChangeText={(text: string) => setLicenseNumber(text.toUpperCase())} placeholder={t('dl_placeholder')} autoCapitalize="characters" />
                <Input label="Date of birth" icon={<Clock3 size={14} color={theme.colors.textSecondary} />} value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" />
                <Input label="Emergency contact" icon={<Phone size={14} color={theme.colors.textSecondary} />} value={emergencyContact} onChangeText={setEmergencyContact} placeholder="+91 98xxxxxx" keyboardType="phone-pad" />
                <Input label="City" icon={<MapPin size={14} color={theme.colors.textSecondary} />} value={city} onChangeText={setCity} placeholder="City / hub" />
                <Input label="Zone" icon={<MapPin size={14} color={theme.colors.textSecondary} />} value={zone} onChangeText={setZone} placeholder="Preferred zone" />
                <Input label="Shift preference" icon={<Clock3 size={14} color={theme.colors.textSecondary} />} value={shiftPreference} onChangeText={setShiftPreference} placeholder="Morning / Evening / Night" />
                <Input label="UPI ID" icon={<Wallet size={14} color={theme.colors.textSecondary} />} value={upiId} onChangeText={setUpiId} placeholder="yourname@upi" autoCapitalize="none" />
            </View>

            <View style={styles.termsRow}>
                <TouchableOpacity
                    style={[styles.checkbox, acceptedTerms && styles.checkboxActive]}
                    onPress={() => setAcceptedTerms(!acceptedTerms)}
                >
                    {acceptedTerms && <Feather name="check" size={12} color="#fff" />}
                </TouchableOpacity>
                <Text style={styles.termsText}>
                    {t('i_agree_to')}{' '}
                    <Text
                        style={styles.termsLink}
                        onPress={() => navigation.navigate('TermsAndConditions')}
                    >
                        {t('terms_conditions')}
                    </Text>
                </Text>
            </View>

            <TouchableOpacity style={styles.mainBtn} onPress={handleRegister} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : (
                    <>
                        <Text style={styles.btnText}>{t('join_network')}</Text>
                        <ChevronRight size={22} color="#fff" />
                    </>
                )}
            </TouchableOpacity>

            {__DEV__ && (
                <TouchableOpacity
                    style={styles.demoBtn}
                    onPress={handleDemoRiderAccess}
                    disabled={loading}
                    activeOpacity={0.9}
                >
                    <Text style={styles.demoBtnText}>Skip OTP / Use Demo Rider</Text>
                </TouchableOpacity>
            )}

            <View style={styles.infoBox}>
                <Feather name="info" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.infoText}>{t('partner_policy_msg')}</Text>
            </View>
            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

const Input = ({ label, icon, ...props }: any) => (
    <View style={styles.inputGroup}>
        <View style={styles.labelRow}>
            {icon}
            <Text style={styles.label}>{label}</Text>
        </View>
        <TextInput
            style={styles.input}
            placeholderTextColor="#94A3B8"
            {...props}
        />
    </View>
);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    content: { padding: 24, paddingTop: 60 },
    header: { marginBottom: 24 },
    badge: { backgroundColor: '#F0FDF4', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 12 },
    badgeText: { fontSize: 10, fontWeight: '900', color: theme.colors.primary, letterSpacing: 0.5 },
    title: { fontSize: 32, fontWeight: '900', color: theme.colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: theme.colors.textSecondary, fontWeight: '600', lineHeight: 22 },
    card: { backgroundColor: '#fff', padding: 24, borderRadius: 32, ...theme.shadows.medium, marginBottom: 24 },
    inputGroup: { marginBottom: 20 },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    label: { fontSize: 11, fontWeight: '900', color: theme.colors.textSecondary, letterSpacing: 0.5 },
    input: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: '700', color: theme.colors.text, borderWidth: 1, borderColor: '#E2E8F0' },
    mainBtn: { height: 64, backgroundColor: theme.colors.primary, borderRadius: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, ...theme.shadows.medium },
    btnText: { fontSize: 18, fontWeight: '900', color: '#fff' },
    demoBtn: {
        height: 56,
        marginTop: 12,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#D1FAE5',
        backgroundColor: '#F0FDF4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    demoBtnText: { fontSize: 14, fontWeight: '900', color: theme.colors.primary, letterSpacing: 0.2 },
    infoBox: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 24 },
    infoText: { fontSize: 12, fontWeight: '600', color: theme.colors.textSecondary, textAlign: 'center' },
    termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24, paddingHorizontal: 10 },
    checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    checkboxActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
    termsText: { fontSize: 13, color: theme.colors.textSecondary, fontWeight: '600' },
    termsLink: { color: theme.colors.primary, fontWeight: '800', textDecorationLine: 'underline' },
});
