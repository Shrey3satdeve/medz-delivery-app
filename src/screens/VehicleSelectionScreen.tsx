import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    ScrollView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../services/LanguageContext';
import { CheckCircle2, ChevronRight, ArrowLeft } from 'lucide-react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

const GREEN = theme.colors.primary;
const YELLOW = theme.colors.secondary;
const DARK = '#0D1B2A';

type VehicleId = 'Motorcycle' | 'Bicycle' | 'EV';

const VEHICLES: { id: VehicleId; nameKey: string; icon: any; iconColor: string; bg: string; desc: string }[] = [
    {
        id: 'Motorcycle',
        nameKey: 'Motorcycle',
        icon: 'motorbike',
        iconColor: '#d97706',
        bg: '#fffbeb',
        desc: 'Best for quick pharma deliveries',
    },
    {
        id: 'Bicycle',
        nameKey: 'Bicycle',
        icon: 'bicycle',
        iconColor: '#0284c7',
        bg: '#f0f9ff',
        desc: 'Eco-friendly short-distance rides',
    },
    {
        id: 'EV',
        nameKey: 'Electric Scooter',
        icon: 'lightning-bolt',
        iconColor: '#7c3aed',
        bg: '#f5f3ff',
        desc: 'Zero emission, smart & silent',
    },
];

export const VehicleSelectionScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const [selected, setSelected] = useState<VehicleId>('Motorcycle');
    const [loading, setLoading] = useState(false);

    const handleNext = async () => {
        const user = auth().currentUser;
        if (!user) {
            Alert.alert('Error', 'Session expired. Please login again.');
            return;
        }
        setLoading(true);
        try {
            // Persist selected vehicle type to Firestore
            await firestore().collection('partners').doc(user.uid).update({
                vehicleType: selected,
                updatedAt: firestore.FieldValue.serverTimestamp(),
            });
            navigation.replace('WaitingApproval');
        } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not save vehicle. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={S.root}>

            {/* ── Header ── */}
            <View style={S.header}>
                <View style={S.headerArc} />
                <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                    <ArrowLeft size={22} color="#fff" strokeWidth={2.5} />
                </TouchableOpacity>
                <View style={S.headerText}>
                    <View style={S.badge}>
                        <Text style={S.badgeText}>STEP 3 / 3</Text>
                    </View>
                    <Text style={S.headerTitle}>{t('select_vehicle')}</Text>
                    <Text style={S.headerSub}>Choose your delivery vehicle</Text>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={S.content}
                showsVerticalScrollIndicator={false}
            >
                {VEHICLES.map((v) => {
                    const isSelected = selected === v.id;
                    return (
                        <TouchableOpacity
                            key={v.id}
                            style={[S.vCard, isSelected && S.vCardActive]}
                            onPress={() => setSelected(v.id)}
                            activeOpacity={0.82}
                        >
                            {/* Icon Box */}
                            <View style={[S.iconBox, { backgroundColor: isSelected ? v.iconColor + '20' : v.bg }]}>
                                <MaterialCommunityIcons
                                    name={v.icon}
                                    size={36}
                                    color={isSelected ? v.iconColor : v.iconColor + 'BB'}
                                />
                            </View>

                            {/* Info */}
                            <View style={S.cardInfo}>
                                <Text style={[S.vName, isSelected && S.vNameActive]}>
                                    {v.nameKey}
                                </Text>
                                <Text style={S.vDesc}>{v.desc}</Text>
                            </View>

                            {/* Selection indicator */}
                            {isSelected ? (
                                <CheckCircle2 size={24} color={GREEN} />
                            ) : (
                                <View style={S.radioOuter}>
                                    <View style={S.radioInner} />
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}

                {/* Info box */}
                <View style={S.infoBox}>
                    <MaterialCommunityIcons name="information-outline" size={16} color={theme.colors.textSecondary} />
                    <Text style={S.infoText}>
                        You can update your vehicle type later from your Profile settings.
                    </Text>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* ── Footer CTA ── */}
            <View style={S.footer}>
                <TouchableOpacity
                    style={[S.nextBtn, loading && { opacity: 0.7 }]}
                    onPress={handleNext}
                    disabled={loading}
                    activeOpacity={0.88}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Text style={S.nextBtnText}>Continue</Text>
                            <ChevronRight size={22} color="#fff" strokeWidth={2.5} />
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F4F6FA' },

    /* Header */
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 56 : 48,
        paddingHorizontal: 20,
        paddingBottom: 28,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',
        shadowColor: DARK,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.45,
        shadowRadius: 22,
        elevation: 18,
    },
    headerArc: {
        position: 'absolute',
        width: 220, height: 220, borderRadius: 110,
        backgroundColor: GREEN + '18',
        bottom: -60, right: -40,
    },
    backBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
        marginBottom: 20,
    },
    headerText: {},
    badge: {
        backgroundColor: GREEN + '30',
        alignSelf: 'flex-start',
        paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 8, marginBottom: 10,
    },
    badgeText: { fontSize: 10, fontWeight: '900', color: '#4ade80', letterSpacing: 0.5 },
    headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: 4 },
    headerSub: { fontSize: 13, color: '#94a3b8', fontWeight: '600' },

    /* Content */
    content: { padding: 20, paddingTop: 24 },

    /* Vehicle Card */
    vCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 18,
        marginBottom: 14,
        borderWidth: 2,
        borderColor: 'transparent',
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    vCardActive: {
        borderColor: GREEN,
        backgroundColor: '#f0fdf4',
    },
    iconBox: {
        width: 64, height: 64, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center',
    },
    cardInfo: { flex: 1 },
    vName: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 3 },
    vNameActive: { color: GREEN },
    vDesc: { fontSize: 12, color: '#64748b', fontWeight: '500', lineHeight: 17 },

    /* Radio indicator (unselected) */
    radioOuter: {
        width: 24, height: 24, borderRadius: 12,
        borderWidth: 2, borderColor: '#e2e8f0',
        justifyContent: 'center', alignItems: 'center',
    },
    radioInner: {
        width: 10, height: 10, borderRadius: 5,
        backgroundColor: 'transparent',
    },

    /* Info box */
    infoBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 14,
        marginTop: 6,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    infoText: {
        flex: 1,
        fontSize: 12,
        color: theme.colors.textSecondary,
        fontWeight: '600',
        lineHeight: 18,
    },

    /* Footer */
    footer: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 36 : 24,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 8,
    },
    nextBtn: {
        height: 64,
        backgroundColor: GREEN,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 14,
        elevation: 10,
    },
    nextBtnText: { fontSize: 18, fontWeight: '900', color: '#fff' },
});
