import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import api from '../api/api';

// REVENUECAT API KEYS:
// Reemplaza estas claves públicas con las que te proporcione el dashboard de RevenueCat:
// Project Settings -> API Keys -> Public App-Specific API Keys
const REVENUECAT_GOOGLE_KEY = 'goog_tu_clave_publica_aqui';
const REVENUECAT_APPLE_KEY = 'appl_tu_clave_publica_aqui';

// Identificadores de Entitlements configurados en RevenueCat
export const ENTITLEMENT_PREMIUM = 'premium';
export const ENTITLEMENT_SUPREMIUM = 'supremium';

let isConfigured = false;

/**
 * Inicializa el SDK de RevenueCat con el ID del usuario
 */
export const initPurchases = async (userId) => {
    try {
        const apiKey = Platform.select({
            ios: REVENUECAT_APPLE_KEY,
            android: REVENUECAT_GOOGLE_KEY,
            default: REVENUECAT_GOOGLE_KEY
        });

        if (!apiKey || apiKey.includes('tu_clave_publica')) {
            console.log('[PurchasesService] RevenueCat API Key pendiente de configurar. Funcionando en modo de prueba.');
            return false;
        }

        Purchases.setLogLevel(LOG_LEVEL.DEBUG);

        if (userId) {
            await Purchases.configure({ apiKey, appUserID: String(userId) });
        } else {
            await Purchases.configure({ apiKey });
        }

        isConfigured = true;
        console.log('[PurchasesService] RevenueCat inicializado correctamente para el usuario:', userId);
        return true;
    } catch (error) {
        console.warn('[PurchasesService] Error al inicializar RevenueCat:', error.message);
        return false;
    }
};

/**
 * Identifica al usuario en RevenueCat cuando inicia sesión
 */
export const identifyUser = async (userId) => {
    if (!isConfigured || !userId) return;
    try {
        await Purchases.logIn(String(userId));
    } catch (error) {
        console.warn('[PurchasesService] Error en logIn de RevenueCat:', error.message);
    }
};

/**
 * Cierra sesión en RevenueCat
 */
export const logoutPurchases = async () => {
    if (!isConfigured) return;
    try {
        await Purchases.logOut();
    } catch (error) {
        console.warn('[PurchasesService] Error en logOut de RevenueCat:', error.message);
    }
};

/**
 * Obtiene las ofertas y paquetes disponibles en Google Play a través de RevenueCat
 */
export const getOfferings = async () => {
    if (!isConfigured) return null;
    try {
        const offerings = await Purchases.getOfferings();
        if (offerings.current !== null && offerings.current.availablePackages.length !== 0) {
            return offerings.current;
        }
        return null;
    } catch (error) {
        console.warn('[PurchasesService] Error obteniendo ofertas:', error.message);
        return null;
    }
};

/**
 * Ejecuta la compra de un paquete (suscripción o paquete consumible de monedas)
 */
export const purchasePackage = async (rcPackage, onBackendSync) => {
    if (!isConfigured) {
        throw new Error('CONFIG_PENDING');
    }

    try {
        const { customerInfo, productIdentifier } = await Purchases.purchasePackage(rcPackage);
        
        // Determinar qué nivel de suscripción tiene el usuario
        let planId = 0;
        if (customerInfo.entitlements.active[ENTITLEMENT_SUPREMIUM]) {
            planId = 2;
        } else if (customerInfo.entitlements.active[ENTITLEMENT_PREMIUM]) {
            planId = 1;
        }

        // Si es una suscripción, sincronizar con nuestra API
        if (planId > 0 && onBackendSync) {
            await api.post('/payments/sync-subscription', { planId });
        }

        return { success: true, customerInfo, productIdentifier, planId };
    } catch (error) {
        if (!error.userCancelled) {
            console.error('[PurchasesService] Error en compra:', error);
            throw error;
        }
        return { success: false, userCancelled: true };
    }
};

/**
 * Restaura compras previas (Requisito obligatorio de Google Play Store y App Store)
 */
export const restorePurchases = async () => {
    if (!isConfigured) {
        throw new Error('CONFIG_PENDING');
    }

    try {
        const customerInfo = await Purchases.restorePurchases();
        let planId = 0;
        if (customerInfo.entitlements.active[ENTITLEMENT_SUPREMIUM]) {
            planId = 2;
        } else if (customerInfo.entitlements.active[ENTITLEMENT_PREMIUM]) {
            planId = 1;
        }

        if (planId > 0) {
            await api.post('/payments/sync-subscription', { planId });
        }

        return { customerInfo, planId };
    } catch (error) {
        console.error('[PurchasesService] Error al restaurar compras:', error);
        throw error;
    }
};

/**
 * Consulta el estado actual de la suscripción
 */
export const checkSubscriptionStatus = async () => {
    if (!isConfigured) return 0;
    try {
        const customerInfo = await Purchases.getCustomerInfo();
        if (customerInfo.entitlements.active[ENTITLEMENT_SUPREMIUM]) {
            return 2;
        } else if (customerInfo.entitlements.active[ENTITLEMENT_PREMIUM]) {
            return 1;
        }
        return 0;
    } catch (error) {
        console.warn('[PurchasesService] Error comprobando estado de suscripción:', error.message);
        return 0;
    }
};
