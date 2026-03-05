import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, TextInput,
    ScrollView, ActivityIndicator, Alert, Platform, KeyboardAvoidingView
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, IndianRupee, Smartphone, Landmark, CheckCircle2 } from 'lucide-react-native';
import { theme } from '../theme';
import { useLanguage } from '../services/LanguageContext';
import auth from '@react-native-firebase/auth';
import { subscribeToWallet, requestWithdrawal, Wallet } from '../services/WalletService';

const GREEN = theme.colors.primary;
const DARK = '#0D1B2A';

export const WithdrawalScreen = () => {
    const navigation = useNavigation<any>();
    const { t } = useLanguage();
    const currentUser = auth().currentUser;

    const [wallet, setWallet] = useState<Wallet | null>(null);
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState<'upi' | 'bank'>('upi');
    const [loading, setLoading] = useState(false);

    // Form State
    const [upiId, setUpiId] = useState('');
    const [accHolder, setAccHolder] = useState('');
    const [accNum, setAccNum] = useState('');
    const [ifsc, setIfsc] = useState('');

    useEffect(() => {
        if (!currentUser) return;
        const unsub = subscribeToWallet(currentUser.uid, setWallet);
        return () => unsub();
    }, [currentUser]);

    const handleWithdraw = async () => {
        const val = parseFloat(amount);
        if (!val || val < 500) return Alert.alert(t('error'), t('min_withdrawal'));
        if (wallet && val > wallet.balance) return Alert.alert(t('error'), t('insufficient_balance'));

        if (method === 'upi' && !upiId.includes('@')) return Alert.alert(t('error'), "Invalid UPI ID");
        if (method === 'bank' && (!accNum || !ifsc)) return Alert.alert(t('error'), "Please fill bank details");

        setLoading(true);
        try {
            const details = method === 'upi' ? { type: 'upi', upiId } : { type: 'bank', accHolder, accNum, ifsc };
            await requestWithdrawal(currentUser!.uid, val, details);

            Alert.alert(
                "Success",
                t('withdraw_success'),
                [{ text: t('done'), onPress: () => navigation.goBack() }]
            );
        } catch (error: any) {
            Alert.alert(t('error'), error.message || "Failed to submit request");
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={S.root}
        >
            <View style={S.header}>
                <TouchableOpacity style={S.backBtn} onPress={() => navigation.goBack()}>
                    <ChevronLeft size={24} color={DARK} strokeWidth={2.5} />
                </TouchableOpacity>
                <Text style={S.headerTitle}>{t('withdraw')}</Text>
            </View>

            <ScrollView contentContainerStyle={S.scroll} showsVerticalScrollIndicator={false}>
                {/* Balance Summary */}
                <View style={S.balanceCard}>
                    <Text style={S.bLabel}>{t('available_payout')}</Text>
                    <Text style={S.bAmount}>₹{wallet?.balance?.toLocaleString() || '0'}</Text>
                </View>

                {/* Amount Input */}
                <View style={S.section}>
                    <Text style={S.sectionLabel}>{t('withdraw_amount')}</Text>
                    <View style={S.inputRow}>
                        <IndianRupee size={20} color={DARK} />
                        <TextInput
                            style={S.amountInput}
                            placeholder="0"
                            keyboardType="number-pad"
                            value={amount}
                            onChangeText={setAmount}
                        />
                    </View>
                    <Text style={S.hint}>{t('min_withdrawal')}</Text>
                </View>

                {/* Method Selection */}
                <View style={S.section}>
                    <Text style={S.sectionLabel}>{t('payout_details')}</Text>
                    <View style={S.methodRow}>
                        <TouchableOpacity
                            style={[S.methodBtn, method === 'upi' && S.methodBtnActive]}
                            onPress={() => setMethod('upi')}
                        >
                            <Smartphone size={20} color={method === 'upi' ? GREEN : '#64748b'} />
                            <Text style={[S.methodText, method === 'upi' && S.methodTextActive]}>{t('upi_id')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[S.methodBtn, method === 'bank' && S.methodBtnActive]}
                            onPress={() => setMethod('bank')}
                        >
                            <Landmark size={20} color={method === 'bank' ? GREEN : '#64748b'} />
                            <Text style={[S.methodText, method === 'bank' && S.methodTextActive]}>{t('bank_account')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Dynamic Form */}
                {method === 'upi' ? (
                    <View style={S.form}>
                        <Text style={S.fieldLabel}>{t('upi_id')}</Text>
                        <TextInput
                            style={S.input}
                            placeholder={t('upi_placeholder')}
                            value={upiId}
                            onChangeText={setUpiId}
                            autoCapitalize="none"
                        />
                    </View>
                ) : (
                    <View style={S.form}>
                        <Text style={S.fieldLabel}>{t('acc_holder')}</Text>
                        <TextInput style={S.input} value={accHolder} onChangeText={setAccHolder} placeholder="e.g. John Doe" />

                        <Text style={S.fieldLabel}>{t('acc_num')}</Text>
                        <TextInput style={S.input} value={accNum} onChangeText={setAccNum} keyboardType="number-pad" placeholder="000000000000" />

                        <Text style={S.fieldLabel}>{t('ifsc')}</Text>
                        <TextInput style={S.input} value={ifsc} onChangeText={setIfsc} autoCapitalize="characters" placeholder="SBIN0001234" />
                    </View>
                )}

                <View style={{ height: 40 }} />
            </ScrollView>

            <View style={S.footer}>
                <TouchableOpacity
                    style={[S.mainBtn, loading && { opacity: 0.7 }]}
                    onPress={handleWithdraw}
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="#fff" /> : (
                        <>
                            <Text style={S.mainBtnText}>{t('submit_withdraw')}</Text>
                            <CheckCircle2 size={20} color="#fff" />
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
};

const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F8FAFC' },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20, paddingBottom: 20, backgroundColor: '#fff'
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: DARK, marginLeft: 16 },
    scroll: { padding: 20 },
    balanceCard: { backgroundColor: DARK, borderRadius: 24, padding: 24, marginBottom: 24 },
    bLabel: { fontSize: 12, fontWeight: '700', color: '#94a3b8', letterSpacing: 1, marginBottom: 8 },
    bAmount: { fontSize: 36, fontWeight: '900', color: '#fff' },
    section: { marginBottom: 24 },
    sectionLabel: { fontSize: 13, fontWeight: '900', color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 },
    inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 16, height: 64, borderWidth: 1, borderColor: '#e2e8f0' },
    amountInput: { flex: 1, fontSize: 24, fontWeight: '900', color: DARK, marginLeft: 12 },
    hint: { fontSize: 12, color: '#64748b', marginTop: 8, fontWeight: '600' },
    methodRow: { flexDirection: 'row', gap: 12 },
    methodBtn: { flex: 1, height: 80, backgroundColor: '#fff', borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e2e8f0' },
    methodBtnActive: { borderColor: GREEN, backgroundColor: GREEN + '08' },
    methodText: { fontSize: 14, fontWeight: '700', color: '#64748b' },
    methodTextActive: { color: GREEN },
    form: { backgroundColor: '#fff', borderRadius: 24, padding: 20, gap: 16, borderWidth: 1, borderColor: '#e2e8f0' },
    fieldLabel: { fontSize: 11, fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase' },
    input: { height: 50, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', fontSize: 16, color: DARK, fontWeight: '700', paddingVertical: 8 },
    footer: { padding: 20, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f1f5f9' },
    mainBtn: { backgroundColor: GREEN, height: 60, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 },
    mainBtnText: { color: '#fff', fontSize: 16, fontWeight: '900' },
});
