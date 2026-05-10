import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, ScrollView, Alert } from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../services/LanguageContext';
import { ArrowLeft, Play, CheckCircle2, PhoneCall } from 'lucide-react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export const AadhaarBenefitsScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ArrowLeft size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('submit_aadhaar')}</Text>
                <TouchableOpacity style={styles.moreBtn}>
                    <MaterialCommunityIcons name="dots-vertical" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                    style={styles.videoCard}
                    activeOpacity={0.86}
                    onPress={() => Alert.alert(
                        'Aadhaar verification',
                        'Verify Aadhaar through the secure KYC flow. DigiLocker opens when provider credentials are configured.',
                        [
                            { text: 'Later', style: 'cancel' },
                            { text: 'Start KYC', onPress: () => navigation.navigate('KYCVerification') },
                        ]
                    )}
                >
                    <View style={styles.videoThumbnail}>
                        <View style={styles.playBadge}>
                            <Play size={20} color="#000" fill="#000" />
                        </View>
                        <Image
                            source={{ uri: 'https://cdn-icons-png.flaticon.com/512/3064/3064197.png' }}
                            style={styles.aadhaarIllo}
                            resizeMode="contain"
                        />
                    </View>
                    <View style={styles.videoOverlay}>
                        <View style={styles.videoInfo}>
                            <Text style={styles.videoTitle}>{t('how_to_verify_aadhaar')}</Text>
                            <View style={styles.durationBadge}>
                                <Text style={styles.durationText}>1m 5s</Text>
                            </View>
                        </View>
                    </View>
                </TouchableOpacity>

                <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>{t('benefits_aadhaar')}</Text>
                    <View style={styles.dividerLine} />
                </View>

                <View style={styles.benefitsCard}>
                    <View style={styles.benefitRow}>
                        <View style={styles.checkFilled}>
                            <CheckCircle2 size={16} color="#4ADE80" />
                        </View>
                        <Text style={styles.benefitMain}>{t('id_verification_time')}</Text>
                        <Text style={styles.benefitInstant}>{t('instant_5_min')}</Text>
                    </View>
                    <View style={[styles.benefitRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
                        <View style={styles.checkEmpty} />
                        <Text style={styles.benefitSub}>{t('without_aadhaar')}</Text>
                        <Text style={styles.benefitSlow}>{t('slow_2_3_days')}</Text>
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.helpBtn}>
                    <PhoneCall size={18} color="#fff" />
                    <Text style={styles.helpText}>{t('help')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.verifyBtn}
                    onPress={() => navigation.navigate('AadhaarVerification')}
                >
                    <Text style={styles.verifyBtnText}>{t('verify_aadhaar')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.skipBtn}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.skipBtnText}>{t('skip_aadhaar')}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: '#fff', marginLeft: 10 },
    moreBtn: { width: 40, height: 40, alignItems: 'flex-end', justifyContent: 'center' },
    content: { flex: 1, paddingHorizontal: 20 },
    videoCard: {
        width: '100%',
        height: 220,
        backgroundColor: '#FFE55C',
        borderRadius: 24,
        overflow: 'hidden',
        marginTop: 10,
        position: 'relative'
    },
    videoThumbnail: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    aadhaarIllo: { width: 140, height: 140, opacity: 0.9 },
    playBadge: {
        position: 'absolute',
        zIndex: 10,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(255,255,255,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#000'
    },
    videoOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20 },
    videoInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    videoTitle: { fontSize: 22, fontWeight: '900', color: '#000', flex: 1 },
    durationBadge: { backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    durationText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 30, gap: 10 },
    dividerLine: { flex: 1, height: 1, backgroundColor: '#333' },
    dividerText: { fontSize: 11, fontWeight: '800', color: '#888', letterSpacing: 1 },
    benefitsCard: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 20 },
    benefitRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#333', marginBottom: 15 },
    checkFilled: { marginRight: 12 },
    checkEmpty: { width: 16, height: 16, marginRight: 12 },
    benefitMain: { flex: 1, fontSize: 16, fontWeight: '700', color: '#fff' },
    benefitInstant: { fontSize: 16, fontWeight: '800', color: '#fff' },
    benefitSub: { flex: 1, fontSize: 14, fontWeight: '600', color: '#AAA' },
    benefitSlow: { fontSize: 14, fontWeight: '700', color: '#AAA' },
    footer: { padding: 20, paddingBottom: 40, alignItems: 'center' },
    helpBtn: {
        position: 'absolute',
        top: -60,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#16A34A',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 30,
        gap: 8,
        ...theme.shadows.medium
    },
    helpText: { color: '#fff', fontWeight: '800', fontSize: 14 },
    verifyBtn: { width: '100%', height: 60, backgroundColor: '#16A34A', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    verifyBtnText: { color: '#fff', fontSize: 18, fontWeight: '800' },
    skipBtn: { paddingVertical: 10 },
    skipBtnText: { color: '#4ADE80', fontSize: 15, fontWeight: '800' }
});
