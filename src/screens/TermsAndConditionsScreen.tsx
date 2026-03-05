import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';

const DARK = '#0D1B2A';

export const TermsAndConditionsScreen = () => {
    const navigation = useNavigation();

    return (
        <View style={S.root}>
            <View style={S.header}>
                <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                    <ChevronLeft size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={S.headerTitle}>Terms & Conditions</Text>
            </View>

            <ScrollView contentContainerStyle={S.scroll}>
                <Text style={S.lastUpdated}>Last Updated: February 27, 2026</Text>

                <Text style={S.sectionTitle}>1. Introduction</Text>
                <Text style={S.text}>
                    Welcome to Medz. By registering as a delivery partner, you agree to comply with and be bound by the following terms and conditions of use.
                </Text>

                <Text style={S.sectionTitle}>2. Partner Eligibility</Text>
                <Text style={S.text}>
                    To be a Medz Delivery Partner, you must be at least 18 years of age, possess a valid driving license, a functional vehicle, and a smartphone. All documents provided must be authentic and valid.
                </Text>

                <Text style={S.sectionTitle}>3. Delivery Responsibilities</Text>
                <Text style={S.text}>
                    As a partner, you are responsible for the safe and timely delivery of medicines and healthcare products. You must maintain hygiene and follow all safety protocols provided by Medz.
                </Text>

                <Text style={S.sectionTitle}>4. Payments and Payouts</Text>
                <Text style={S.text}>
                    Earnings are calculated per delivery. Payouts will be processed according to the schedule mentioned in the app. Medz reserves the right to withhold payments in case of fraudulent activity or policy violations.
                </Text>

                <Text style={S.sectionTitle}>5. Code of Conduct</Text>
                <Text style={S.text}>
                    Partners must behave professionally with customers and pharmacy staff. Rude behavior, harassment, or any illegal activity will lead to immediate account termination.
                </Text>

                <Text style={S.sectionTitle}>6. Privacy Policy</Text>
                <Text style={S.text}>
                    Your location data is collected while you are 'On Duty' to facilitate order assignments and tracking. Please refer to our full Privacy Policy within the app for more details.
                </Text>

                <Text style={S.sectionTitle}>7. Support</Text>
                <Text style={S.text}>
                    For any queries, contact us at support.medz.in or call 9156330140.
                </Text>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#fff' },
    header: {
        backgroundColor: DARK,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20,
        paddingBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center',
    },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
    scroll: { padding: 20 },
    lastUpdated: { fontSize: 12, color: '#64748b', marginBottom: 20 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: DARK, marginTop: 20, marginBottom: 8 },
    text: { fontSize: 14, color: '#475569', lineHeight: 22 },
});
