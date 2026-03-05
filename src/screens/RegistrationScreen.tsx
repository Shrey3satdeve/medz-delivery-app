import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { useLanguage } from '../services/LanguageContext';
import { Feather } from '@expo/vector-icons';
import { Truck, CreditCard, User, ChevronRight } from 'lucide-react-native';

export const RegistrationScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [loading, setLoading] = useState(false);

    const [name, setName] = useState('');
    const [vehicleNumber, setVehicleNumber] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');
    const [acceptedTerms, setAcceptedTerms] = useState(false);

    const handleRegister = async () => {
        if (!name || !vehicleNumber || !licenseNumber) {
            Alert.alert(t('error'), t('help_us_setup')); // Fallback translation
            return;
        }

        if (!acceptedTerms) {
            Alert.alert(t('error'), t('i_agree_to') + " " + t('terms_conditions'));
            return;
        }

        setLoading(true);
        try {
            const user = auth().currentUser;
            if (!user) {
                Alert.alert("Error", "User session not found.");
                return;
            }

            await firestore().collection('partners').doc(user.uid).set({
                name,
                phone: user.phoneNumber,
                vehicleNumber,
                licenseNumber,
                vehicleType: '',               // Will be set on VehicleSelectionScreen
                isOnline: false,
                status: 'pending',
                kycStatus: 'not_submitted',
                createdAt: firestore.FieldValue.serverTimestamp(),
                updatedAt: firestore.FieldValue.serverTimestamp(),
            });

            navigation.replace('VehicleSelection'); // Next step: choose vehicle type
        } catch (error: any) {
            Alert.alert("Registration Failed", error.message);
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
                <Text style={styles.subtitle}>{t('help_us_setup')}</Text>
            </View>

            <View style={styles.card}>
                <View style={styles.inputGroup}>
                    <View style={styles.labelRow}>
                        <User size={14} color={theme.colors.textSecondary} />
                        <Text style={styles.label}>{t('full_name')}</Text>
                    </View>
                    <TextInput
                        style={styles.input}
                        placeholder={t('full_name_placeholder')}
                        placeholderTextColor="#94A3B8"
                        value={name}
                        onChangeText={setName}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <View style={styles.labelRow}>
                        <Truck size={14} color={theme.colors.textSecondary} />
                        <Text style={styles.label}>{t('vehicle_number')}</Text>
                    </View>
                    <TextInput
                        style={styles.input}
                        placeholder={t('vehicle_num_placeholder')}
                        placeholderTextColor="#94A3B8"
                        value={vehicleNumber}
                        onChangeText={setVehicleNumber}
                        autoCapitalize="characters"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <View style={styles.labelRow}>
                        <CreditCard size={14} color={theme.colors.textSecondary} />
                        <Text style={styles.label}>{t('driving_license')}</Text>
                    </View>
                    <TextInput
                        style={styles.input}
                        placeholder={t('dl_placeholder')}
                        placeholderTextColor="#94A3B8"
                        value={licenseNumber}
                        onChangeText={setLicenseNumber}
                        autoCapitalize="characters"
                    />
                </View>

                {/* Vehicle type selected on next screen (VehicleSelectionScreen) */}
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

            <View style={styles.infoBox}>
                <Feather name="info" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.infoText}>{t('partner_policy_msg')}</Text>
            </View>
            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    content: { padding: 24, paddingTop: 60 },
    header: { marginBottom: 32 },
    badge: { backgroundColor: '#F0FDF4', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 12 },
    badgeText: { fontSize: 10, fontWeight: '900', color: theme.colors.primary, letterSpacing: 0.5 },
    title: { fontSize: 32, fontWeight: '900', color: theme.colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: theme.colors.textSecondary, fontWeight: '600', lineHeight: 22 },
    card: { backgroundColor: '#fff', padding: 24, borderRadius: 32, ...theme.shadows.medium, marginBottom: 32 },
    inputGroup: { marginBottom: 24 },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    label: { fontSize: 11, fontWeight: '900', color: theme.colors.textSecondary, letterSpacing: 0.5 },
    input: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: '700', color: theme.colors.text, borderWidth: 1, borderColor: '#E2E8F0' },
    typeRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
    typeBtn: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 20, padding: 16, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#E2E8F0' },
    typeBtnActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
    iconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
    typeText: { fontSize: 13, fontWeight: '800', color: theme.colors.textSecondary },
    typeTextActive: { color: '#fff' },
    mainBtn: { height: 64, backgroundColor: theme.colors.primary, borderRadius: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, ...theme.shadows.medium },
    btnText: { fontSize: 18, fontWeight: '900', color: '#fff' },
    infoBox: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 24 },
    infoText: { fontSize: 12, fontWeight: '600', color: theme.colors.textSecondary, textAlign: 'center' },
    termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24, paddingHorizontal: 10 },
    checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    checkboxActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
    termsText: { fontSize: 13, color: theme.colors.textSecondary, fontWeight: '600' },
    termsLink: { color: theme.colors.primary, fontWeight: '800', textDecorationLine: 'underline' }
});


