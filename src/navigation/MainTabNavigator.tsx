import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DashboardScreen } from '../screens/DashboardScreen';
import { AvailableOrdersScreen } from '../screens/AvailableOrdersScreen';
import { EarningsScreen } from '../screens/EarningsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { theme } from '../theme';
import {
    LayoutDashboard, Package, IndianRupee, User
} from 'lucide-react-native';

const Tab = createBottomTabNavigator();

const GREEN = theme.colors.primary;
const DARK = '#0D1B2A';

const TabIcon = ({
    icon: Icon, label, focused,
}: {
    icon: any; label: string; focused: boolean;
}) => (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
        <Icon size={22} color={focused ? GREEN : '#94a3b8'} strokeWidth={focused ? 2.5 : 2} />
        <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>
            {label}
        </Text>
    </View>
);

export const MainTabNavigator = () => {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: tabStyles.bar,
                tabBarShowLabel: false,
            }}
        >
            <Tab.Screen
                name="DashboardTab"
                component={DashboardScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon icon={LayoutDashboard} label="Home" focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="OrdersTab"
                component={AvailableOrdersScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon icon={Package} label="Orders" focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="EarningsTab"
                component={EarningsScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon icon={IndianRupee} label="Earnings" focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="ProfileTab"
                component={ProfileScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon icon={User} label="Profile" focused={focused} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const tabStyles = StyleSheet.create({
    bar: {
        backgroundColor: '#fff',
        borderTopWidth: 0,
        height: Platform.OS === 'ios' ? 88 : 72,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        // shadow
        shadowColor: DARK,
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 20,
        paddingBottom: Platform.OS === 'ios' ? 24 : 8,
        paddingTop: 8,
        // clip shadow
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
    iconWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 16,
    },
    iconWrapActive: {
        backgroundColor: GREEN + '14',
    },
    label: {
        fontSize: 10,
        fontWeight: '700',
        color: '#94a3b8',
    },
    labelActive: {
        color: GREEN,
        fontWeight: '900',
    },
});
