import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions, Animated, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../theme';
import { Order, getDeliveryPayout, getOrderTypeLabel } from '../services/OrderService';
import { BellRing, MapPin, Package, IndianRupee, X, ArrowRight } from 'lucide-react-native';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

interface Props {
    visible: boolean;
    order: Order | null;
    onAccept: () => void;
    onDecline: () => void;
    distanceKm?: number; // Real distance from driver location to pickup
}

export const IncomingOrderModal: React.FC<Props> = ({ visible, order, onAccept, onDecline, distanceKm }) => {
    const [timer, setTimer] = useState(30);
    const progress = React.useRef(new Animated.Value(1)).current;
    const soundRef = React.useRef<Audio.Sound | null>(null);

    async function playSound() {
        try {
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                playThroughEarpieceAndroid: false, // ✅ Fixed property name
            });
            const { sound } = await Audio.Sound.createAsync(
                { uri: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3' }, // Professional notification ping
                { shouldPlay: true, isLooping: true, volume: 1.0 }
            );
            soundRef.current = sound;
        } catch (error) {
            console.log('Error playing sound:', error);
        }
    }

    async function stopSound() {
        if (soundRef.current) {
            try {
                await soundRef.current.stopAsync();
                await soundRef.current.unloadAsync();
            } catch (e) { }
            soundRef.current = null;
        }
    }

    useEffect(() => {
        let interval: any;
        if (visible && order) {
            setTimer(30);
            progress.setValue(1);
            playSound();

            Animated.timing(progress, {
                toValue: 0,
                duration: 30000,
                useNativeDriver: false,
            }).start();

            interval = setInterval(() => {
                setTimer((prev) => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        stopSound();
                        onDecline();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            stopSound();
        }
        return () => {
            if (interval) clearInterval(interval);
            stopSound();
        };
    }, [visible, order]);

    if (!order) return null;

    return (
        <Modal visible={visible} transparent={true} animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.content}>
                    {/* Ripple/Indicator Header */}
                    <View style={styles.header}>
                        <View style={styles.timerRing}>
                            <Text style={styles.timerText}>{timer}</Text>
                        </View>
                        <View style={styles.headerInfo}>
                            <Text style={styles.incomingLabel}>NEW REQUEST</Text>
                            <Text style={styles.headerTitle}>Delivery Available</Text>
                        </View>
                        <MaterialCommunityIcons name="flash" size={24} color="#F59E0B" />
                    </View>

                    {/* Progress Bar (Time Running Out) */}
                    <View style={styles.progressTrack}>
                        <Animated.View style={[
                            styles.progressBar,
                            {
                                width: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: ['0%', '100%']
                                })
                            }
                        ]} />
                    </View>

                    {/* Stats Summary */}
                    <View style={styles.statsRow}>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>PAYOUT</Text>
                            <View style={styles.statContent}>
                                <IndianRupee size={14} color="#059669" strokeWidth={3} />
                                <Text style={styles.statValue}>₹{getDeliveryPayout(order)}</Text>
                            </View>
                            <Text style={styles.statHint}>Driver earning only</Text>
                        </View>
                        <View style={styles.vDivider} />
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>DISTANCE</Text>
                            <Text style={styles.statValue}>
                                {distanceKm != null ? `${distanceKm.toFixed(1)} km` : '--'}
                            </Text>
                            <Text style={styles.statHint}>Pickup travel</Text>
                        </View>
                        <View style={styles.vDivider} />
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>ITEMS</Text>
                            <Text style={styles.statValue}>{order.items?.length || 0}</Text>
                            <Text style={styles.statHint}>{getOrderTypeLabel(order)}</Text>
                        </View>
                    </View>

                    {/* Route Details */}
                    <View style={styles.routeBox}>
                        <View style={styles.routeItem}>
                            <View style={[styles.routeIconBox, { backgroundColor: '#F0FDF4' }]}>
                                <MapPin size={16} color={theme.colors.primary} />
                            </View>
                            <View style={styles.routeInfo}>
                                <Text style={styles.routeLabel}>PICKUP FROM</Text>
                                <Text style={styles.routeText} numberOfLines={1}>{order.pickupLocation || "Central Pharmacy"}</Text>
                            </View>
                        </View>

                        <View style={styles.routeLine} />

                        <View style={styles.routeItem}>
                            <View style={[styles.routeIconBox, { backgroundColor: '#EFF6FF' }]}>
                                <Package size={16} color="#3B82F6" />
                            </View>
                            <View style={styles.routeInfo}>
                                <Text style={styles.routeLabel}>DELIVER TO</Text>
                                <Text style={styles.routeText} numberOfLines={1}>{order.userAddress}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Action Bar */}
                    <View style={styles.actions}>
                        <TouchableOpacity style={styles.declineBtn} onPress={onDecline}>
                            <X size={20} color="#64748B" />
                            <Text style={styles.declineText}>PASS</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.acceptBtn} onPress={onAccept}>
                            <Text style={styles.acceptText}>ACCEPT ORDER</Text>
                            <ArrowRight size={20} color="#fff" strokeWidth={3} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.9)', justifyContent: 'flex-end' },
    content: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 44 : 32,
        ...theme.shadows.large
    },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    timerRing: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: '#FEF2F2',
        borderWidth: 3,
        borderColor: '#EF4444',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16
    },
    timerText: { fontSize: 20, fontWeight: '900', color: '#EF4444' },
    headerInfo: { flex: 1 },
    incomingLabel: { fontSize: 10, fontWeight: '900', color: theme.colors.primary, letterSpacing: 1.5, marginBottom: 2 },
    headerTitle: { fontSize: 22, fontWeight: '900', color: theme.colors.text },
    progressTrack: { height: 4, backgroundColor: '#F1F5F9', borderRadius: 2, marginBottom: 24, overflow: 'hidden' },
    progressBar: { height: '100%', backgroundColor: '#EF4444' },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#F1F5F9'
    },
    statBox: { flex: 1, alignItems: 'center' },
    statLabel: { fontSize: 10, fontWeight: '900', color: '#64748B', marginBottom: 6, letterSpacing: 0.5 },
    statContent: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    statValue: { fontSize: 18, fontWeight: '900', color: theme.colors.text },
    statHint: { fontSize: 10, fontWeight: '700', color: '#94a3b8', marginTop: 4 },
    vDivider: { width: 1, height: '60%', backgroundColor: '#E2E8F0', alignSelf: 'center' },
    routeBox: { marginBottom: 32, paddingHorizontal: 4 },
    routeItem: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    routeIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    routeInfo: { flex: 1 },
    routeLabel: { fontSize: 9, fontWeight: '900', color: '#64748B', letterSpacing: 0.5, marginBottom: 2 },
    routeText: { fontSize: 15, fontWeight: '700', color: theme.colors.text },
    routeLine: { width: 2, height: 24, backgroundColor: '#F1F5F9', marginLeft: 19, marginVertical: 4 },
    actions: { flexDirection: 'row', gap: 12 },
    declineBtn: {
        flex: 1,
        height: 64,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    declineText: { fontSize: 14, fontWeight: '900', color: '#64748B', letterSpacing: 1 },
    acceptBtn: {
        flex: 2.5,
        height: 64,
        borderRadius: 20,
        backgroundColor: theme.colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        ...theme.shadows.medium
    },
    acceptText: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: 1 }
});
