import React, { useState, useContext, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Modal, FlatList, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    ShoppingBag, Snowflake, Palette, Shield, Lock, Check, X,
    Star, Crown, Zap, Coins, Heart, Sparkles, Box, LayoutGrid, Shirt, Image as ImageIcon, RotateCcw
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../api/api';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

import { useLanguage } from '../context/LanguageContext';
import { useFocusEffect } from '@react-navigation/native';
import { 
    getOfferings, 
    purchasePackage, 
    restorePurchases, 
    checkSubscriptionStatus,
    ENTITLEMENT_PREMIUM,
    ENTITLEMENT_SUPREMIUM 
} from '../services/PurchasesService';

const { width } = Dimensions.get('window');

export default function ShopScreen({ route, navigation }) {
    const { user, updateUserData } = useContext(AuthContext);
    const { theme, toggleTheme, isDark } = useTheme();
    // Removed PetContext
    const { t } = useLanguage();
    const colors = theme.colors;

    const [activeTab, setActiveTab] = useState('all'); // all, potions, subscriptions, coins
    const [coins, setCoins] = useState(0);
    const [loading, setLoading] = useState(false);
    const [habits, setHabits] = useState([]);
    const [showHabitSelector, setShowHabitSelector] = useState(false);
    const [billingCycle, setBillingCycle] = useState('monthly');

    const [rcOfferings, setRcOfferings] = useState(null);

    const FREEZE_PRICE = 75;

    const loadData = async () => {
        try {
            const [statsRes, habitsRes] = await Promise.all([
                api.get('/gamification/stats'),
                api.get('/habits')
            ]);
            setCoins(statsRes.data.coins);
            setHabits(habitsRes.data);

            // Cargar paquetes y precios oficiales desde RevenueCat (Google Play)
            const offerings = await getOfferings();
            if (offerings) {
                setRcOfferings(offerings);
            }
        } catch (error) {
            setCoins(1500); // Fallback for testing
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    // --- ACTIONS ---

    const handleRestore = async () => {
        setLoading(true);
        try {
            const { planId } = await restorePurchases();
            if (planId > 0) {
                updateUserData({ ...user, subscriptionPlan: planId });
                Alert.alert(t('success'), "Tus compras anteriores han sido restauradas con éxito.");
            } else {
                Alert.alert("Información", "No se encontraron suscripciones activas asociadas a esta cuenta.");
            }
        } catch (error) {
            if (error.message === 'CONFIG_PENDING') {
                Alert.alert("Modo Desarrollo", "RevenueCat está listo. Se conectará con Google Play una vez configures tu clave en PurchasesService.js.");
            } else {
                Alert.alert("Error al restaurar", error.message || "No se pudieron restaurar las compras.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleBuyFreeze = () => {
        if (coins < FREEZE_PRICE) {
            Alert.alert(t('insufficientFunds'), `${t('insufficientFunds')} (${FREEZE_PRICE} 🪙)`);
            return;
        }
        setShowHabitSelector(true);
    };

    const confirmPurchaseFreeze = async (habitId) => {
        setShowHabitSelector(false);
        setLoading(true);
        try {
            await api.post(`/gamification/purchase-streak-freeze/${habitId}`);
            setCoins(prev => prev - FREEZE_PRICE);
            Alert.alert(t('success'), "Tu racha está protegida.");
        } catch (error) {
            Alert.alert("Error", error.response?.data?.message || "Error.");
        } finally {
            setLoading(false);
        }
    };

    const handleBuyCoins = async (packageId, price, amount) => {
        Alert.alert(
            t('confirm'),
            `${t('buy')} ${amount} ${t('coins')} ($${price} MXN)?`,
            [
                { text: t('cancel'), style: "cancel" },
                {
                    text: t('buy'),
                    onPress: async () => {
                        setLoading(true);
                        try {
                            // Si RevenueCat tiene paquetes cargados para este pack
                            const rcPackage = rcOfferings?.availablePackages?.find(
                                p => p.identifier === packageId || p.product.identifier.includes(packageId)
                            );

                            if (rcPackage) {
                                const result = await purchasePackage(rcPackage);
                                if (!result.success) return;
                            }

                            // Acreditar monedas en el servidor
                            const res = await api.post('/payments/credit-coins', {
                                packageId: packageId,
                                coinsAmount: amount
                            });

                            if (res.data?.newBalance !== undefined) {
                                setCoins(res.data.newBalance);
                            } else {
                                setCoins(prev => prev + amount);
                            }

                            Alert.alert(t('success'), `¡Has recibido ${amount} monedas! 🎉`);
                        } catch (error) {
                            if (error.message === 'CONFIG_PENDING') {
                                // Modo desarrollador / antes de Google Play Console
                                try {
                                    const res = await api.post('/payments/credit-coins', {
                                        packageId: packageId,
                                        coinsAmount: amount
                                    });
                                    setCoins(res.data?.newBalance ?? (prev => prev + amount));
                                    Alert.alert("Prueba Local Exitosa", `Monedas acreditadas en la base de datos (${amount} 🪙).`);
                                } catch (e) {
                                    Alert.alert(t('error'), "No se pudo completar la operación.");
                                }
                            } else {
                                Alert.alert(t('error'), error.message || "Error al procesar la compra.");
                            }
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const handleSubscribe = async (planId, name, monthlyPrice, yearlyPrice) => {
        const price = billingCycle === 'monthly' ? monthlyPrice : yearlyPrice;
        const period = billingCycle === 'monthly' ? 'al mes' : 'al año';

        if (user?.subscriptionPlan >= planId) {
            Alert.alert("Ya activo", `Ya tienes el plan ${name} o superior.`);
            return;
        }

        Alert.alert(
            `Suscribirse a ${name}`,
            `Obtendrás beneficios exclusivos por $${price} MXN ${period}.`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Suscribirme",
                    onPress: async () => {
                        setLoading(true);
                        try {
                            // Buscar paquete correspondiente en RevenueCat
                            const searchId = planId === 2 
                                ? (billingCycle === 'monthly' ? 'supremium_monthly' : 'supremium_yearly')
                                : (billingCycle === 'monthly' ? 'premium_monthly' : 'premium_yearly');

                            const rcPackage = rcOfferings?.availablePackages?.find(
                                p => p.identifier.toLowerCase().includes(searchId) || p.packageType?.toLowerCase().includes(billingCycle)
                            );

                            if (rcPackage) {
                                const result = await purchasePackage(rcPackage, true);
                                if (!result.success) return;
                                updateUserData({ ...user, subscriptionPlan: planId });
                                Alert.alert("¡Bienvenido!", `¡Tu suscripción a ${name} está activa! 🎉`);
                                return;
                            }

                            // Sincronizar con el backend
                            await api.post('/payments/sync-subscription', { planId });
                            updateUserData({ ...user, subscriptionPlan: planId });
                            Alert.alert("¡Bienvenido!", `¡Plan ${name} activado con éxito!`);
                        } catch (error) {
                            Alert.alert("Error", error.message || "No se pudo procesar la suscripción.");
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    // --- UI COMPONENTS ---

    const TabButton = ({ id, label, icon: Icon }) => (
        <TouchableOpacity
            style={[styles.tabBtn, activeTab === id && { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}
            onPress={() => setActiveTab(id)}
        >
            <Icon size={20} color={activeTab === id ? colors.primary : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === id ? colors.primary : colors.textSecondary }]}>{label}</Text>
        </TouchableOpacity>
    );

    const SectionHeader = ({ title }) => (
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{title}</Text>
    );

    const ItemCard = ({ name, desc, price, icon: Icon, color, bgColor, onPress }) => (
        <TouchableOpacity
            style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}
            onPress={onPress}
        >
            <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                <Icon size={32} color={color} />
            </View>
            <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: colors.text }]}>{name}</Text>
                <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{desc}</Text>
                <Text style={[styles.price, { color: colors.primary }]}>
                    {`${price} 🪙`}
                </Text>
            </View>
            <View style={[styles.buyBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.buyText, { color: '#FFF' }]}>{t('buy')}</Text>
            </View>
        </TouchableOpacity>
    );

    const SubscriptionCard = ({ title, monthlyPrice, yearlyPrice, features, gradientColors, planId }) => {
        const isCurrent = user?.subscriptionPlan === planId;
        const price = billingCycle === 'monthly' ? monthlyPrice : yearlyPrice;
        const period = billingCycle === 'monthly' ? '/mes' : '/año';

        return (
            <TouchableOpacity
                style={[styles.subCard, { borderColor: isCurrent ? colors.success : 'transparent', borderWidth: isCurrent ? 2 : 0 }]}
                onPress={() => handleSubscribe(planId, title, monthlyPrice, yearlyPrice)}
                disabled={isCurrent}
            >
                <LinearGradient colors={gradientColors} style={styles.subGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.subTitle}>{title}</Text>
                        {isCurrent && <View style={styles.badge}><Text style={styles.badgeText}>ACTIVO</Text></View>}
                    </View>
                    <Text style={styles.subPrice}>${price} MXN<Text style={styles.subPeriod}>{period}</Text></Text>
                    <View style={styles.featuresList}>
                        {features.map((f, i) => (
                            <View key={i} style={styles.featureRow}>
                                <Check size={14} color="#FFF" style={{ marginRight: 6 }} />
                                <Text style={styles.featureText}>{f}</Text>
                            </View>
                        ))}
                    </View>
                </LinearGradient>
            </TouchableOpacity>
        );
    };

    const CoinPackCard = ({ amount, price, id, iconColor }) => (
        <TouchableOpacity
            style={[styles.coinPack, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => handleBuyCoins(id, price, amount)}
        >
            <View style={[styles.coinIconBg, { backgroundColor: iconColor + '20' }]}>
                <Coins size={24} color={iconColor} />
            </View>
            <Text style={[styles.coinAmount, { color: colors.text }]}>{amount}</Text>
            <Text style={[styles.coinPrice, { color: colors.primary }]}>${price}</Text>
        </TouchableOpacity>
    );

    // --- SECTIONS ---

    const PotionsSection = () => (
        <View>
            <SectionHeader title={t('potions')} />
            <ItemCard name="Congelador" desc="Protege tu racha 1 día." price={FREEZE_PRICE} icon={Snowflake} color="#0EA5E9" bgColor="#E0F2FE" onPress={handleBuyFreeze} />
        </View>
    );

    const SubscriptionsSection = () => (
        <View style={{ marginBottom: 20 }}>
            <SectionHeader title="Suscripciones" />
            <View style={[styles.toggleContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TouchableOpacity style={[styles.toggleBtn, billingCycle === 'monthly' && { backgroundColor: colors.primary }]} onPress={() => setBillingCycle('monthly')}>
                    <Text style={[styles.toggleText, { color: billingCycle === 'monthly' ? '#FFF' : colors.text }]}>Mensual</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.toggleBtn, billingCycle === 'yearly' && { backgroundColor: colors.primary }]} onPress={() => setBillingCycle('yearly')}>
                    <Text style={[styles.toggleText, { color: billingCycle === 'yearly' ? '#FFF' : colors.text }]}>Anual</Text>
                </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ overflow: 'visible' }}>
                <View style={{ width: 20 }} />
                <SubscriptionCard planId={1} title="Premium" monthlyPrice={49} yearlyPrice={399} gradientColors={['#F59E0B', '#D97706']} features={["35 Hábitos", "Stats Pro", "1 Freeze/mes"]} />
                <View style={{ width: 15 }} />
                <SubscriptionCard planId={2} title="Supremium" monthlyPrice={89} yearlyPrice={599} gradientColors={['#8B5CF6', '#6D28D9']} features={["∞ Hábitos", "Temas Pro", "1 Freeze/sem"]} />
                <View style={{ width: 20 }} />
            </ScrollView>

            <TouchableOpacity 
                style={[styles.restoreBtn, { borderColor: colors.border }]} 
                onPress={handleRestore}
            >
                <RotateCcw size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={[styles.restoreText, { color: colors.textSecondary }]}>Restaurar Compras Anteriores</Text>
            </TouchableOpacity>
        </View>
    );

    const CoinsSection = () => (
        <View>
            <SectionHeader title={t('coins')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
                <CoinPackCard amount={100} price={19} id="s" iconColor="#9CA3AF" />
                <CoinPackCard amount={550} price={59} id="m" iconColor="#F59E0B" />
                <CoinPackCard amount={1500} price={149} id="l" iconColor="#10B981" />
                <CoinPackCard amount={5000} price={399} id="xl" iconColor="#8B5CF6" />
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>{t('shopTitle')}</Text>
                <View style={styles.coinBadge}>
                    <Text style={styles.coinText}>{coins} 🪙</Text>
                </View>
            </View>

            <View style={styles.tabsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
                    <TabButton id="all" label="Todo" icon={LayoutGrid} />
                    <TabButton id="potions" label={t('potions')} icon={Zap} />
                    <TabButton id="coins" label={t('coins')} icon={Coins} />
                </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {(activeTab === 'all' || activeTab === 'potions') && <PotionsSection />}
                {(activeTab === 'all') && <SubscriptionsSection />}
                {(activeTab === 'all' || activeTab === 'coins') && <CoinsSection />}
            </ScrollView>

            {/* MODAL FREEZE */}
            <Modal visible={showHabitSelector} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>Usar Congelador</Text>
                            <TouchableOpacity onPress={() => setShowHabitSelector(false)}><X color={colors.textSecondary} size={24} /></TouchableOpacity>
                        </View>
                        <FlatList
                            data={habits}
                            keyExtractor={item => item.id.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={[styles.habitOption, { borderColor: colors.border }]} onPress={() => confirmPurchaseFreeze(item.id)}>
                                    <Text style={{ fontSize: 24, marginRight: 12 }}>{item.icon}</Text>
                                    <View><Text style={[styles.habitOptionTitle, { color: colors.text }]}>{item.name}</Text></View>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>

            {loading && <View style={styles.loadingOverlay}><ActivityIndicator size="large" color={colors.primary} /></View>}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
    title: { fontSize: 28, fontWeight: 'bold' },
    coinBadge: { backgroundColor: '#FBBF24', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    coinText: { color: '#000', fontWeight: 'bold', fontSize: 16 },

    tabsContainer: { marginBottom: 16, height: 40 },
    tabBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'transparent', gap: 6 },
    tabText: { fontWeight: '600', fontSize: 14 },

    content: { paddingVertical: 10 },
    sectionTitle: { fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 12, marginLeft: 20, letterSpacing: 1, marginTop: 12 },

    itemCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 12, marginHorizontal: 20, borderWidth: 1 },
    iconContainer: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    itemInfo: { flex: 1, marginRight: 10 },
    itemName: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
    itemDesc: { fontSize: 12, marginBottom: 4 },
    price: { fontSize: 14, fontWeight: 'bold' },
    buyBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    buyText: { fontWeight: 'bold', fontSize: 12 },

    // Subscriptions
    subCard: { width: 240, height: 180, borderRadius: 20, overflow: 'hidden', elevation: 5, marginRight: 16 },
    subGradient: { flex: 1, padding: 16, justifyContent: 'space-between' },
    subTitle: { color: '#FFF', fontWeight: 'bold', fontSize: 18 },
    subPrice: { color: '#FFF', fontWeight: '900', fontSize: 24 },
    subPeriod: { fontSize: 12, fontWeight: 'normal' },
    featuresList: { marginTop: 8 },
    featureRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
    featureText: { color: '#FFF', fontSize: 10, fontWeight: '600' },
    badge: { backgroundColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },

    toggleContainer: { flexDirection: 'row', alignSelf: 'center', borderRadius: 20, padding: 4, borderWidth: 1, marginBottom: 16 },
    toggleBtn: { paddingVertical: 6, paddingHorizontal: 20, borderRadius: 16 },
    toggleText: { fontWeight: 'bold', fontSize: 14 },

    // Coin Packs
    coinPack: { width: width / 2 - 30, padding: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    coinIconBg: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    coinAmount: { fontWeight: 'bold', fontSize: 18, marginVertical: 8 },
    coinPrice: { fontWeight: 'bold', fontSize: 14 },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, height: '50%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle: { fontSize: 20, fontWeight: 'bold' },
    habitOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderRadius: 12, marginBottom: 10 },
    habitOptionTitle: { fontWeight: 'bold', fontSize: 16 },

    restoreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 14, alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
    restoreText: { fontSize: 12, fontWeight: '600' },

    loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }
});