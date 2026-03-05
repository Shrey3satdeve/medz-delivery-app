import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { theme } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../services/LanguageContext';
import { CheckCircle2, ChevronRight } from 'lucide-react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const LANGUAGES = [
    { code: 'en', name: 'English', sub: 'Default Language', icon: 'alphabet-latin' },
    { code: 'hi', name: 'Hindi', sub: 'हिंदी - भारत की राष्ट्रभाषा', icon: 'alphabet-hindi' },
    { code: 'mr', name: 'Marathi', sub: 'मराठी - महाराष्ट्र राजभाषा', icon: 'alphabet-marathi' },
];

export const LanguageSelectionScreen = () => {
    const navigation = useNavigation<any>();
    const { language, setLanguage, t } = useLanguage();

    const handleSelect = async (code: any) => {
        await setLanguage(code);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <MaterialCommunityIcons name="translate" size={48} color={theme.colors.primary} />
                <Text style={styles.title}>{t('select_language')}</Text>
                <Text style={styles.subtitle}>कृपया अपनी पसंदीदा भाषा चुनें</Text>
            </View>

            <View style={styles.content}>
                {LANGUAGES.map((lang) => (
                    <TouchableOpacity
                        key={lang.code}
                        style={[
                            styles.langCard,
                            language === lang.code && styles.langCardActive
                        ]}
                        onPress={() => handleSelect(lang.code)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.iconBox, language === lang.code && styles.iconBoxActive]}>
                            {lang.code === 'en' ? (
                                <Text style={[styles.iconAlpha, language === lang.code && { color: '#fff' }]}>Aa</Text>
                            ) : lang.code === 'hi' ? (
                                <Text style={[styles.iconAlpha, language === lang.code && { color: '#fff' }]}>अ</Text>
                            ) : (
                                <Text style={[styles.iconAlpha, language === lang.code && { color: '#fff' }]}>म</Text>
                            )}
                        </View>
                        <View style={styles.langInfo}>
                            <Text style={styles.langName}>{lang.name}</Text>
                            <Text style={styles.langSub}>{lang.sub}</Text>
                        </View>
                        {language === lang.code ? (
                            <CheckCircle2 size={24} color={theme.colors.primary} />
                        ) : (
                            <ChevronRight size={20} color="#CBD5E1" />
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.continueBtn}
                    onPress={() => navigation.navigate('Login')}
                >
                    <Text style={styles.continueBtnText}>{t('continue')}</Text>
                    <ChevronRight size={20} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { padding: 40, paddingTop: 100, alignItems: 'center' },
    title: { fontSize: 28, fontWeight: '900', color: '#1E293B', marginTop: 24 },
    subtitle: { fontSize: 16, color: '#64748B', marginTop: 8, fontWeight: '600' },
    content: { flex: 1, padding: 24, gap: 16 },
    langCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: 'transparent',
        ...theme.shadows.small
    },
    langCardActive: { borderColor: theme.colors.primary, backgroundColor: '#F0FDF4' },
    iconBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    iconBoxActive: { backgroundColor: theme.colors.primary },
    iconAlpha: { fontSize: 20, fontWeight: '900', color: '#64748B' },
    langInfo: { flex: 1 },
    langName: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    langSub: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '600' },
    footer: { padding: 24, paddingBottom: 60 },
    continueBtn: {
        height: 64,
        backgroundColor: theme.colors.primary,
        borderRadius: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        ...theme.shadows.medium
    },
    continueBtnText: { color: '#fff', fontSize: 18, fontWeight: '900' }
});
