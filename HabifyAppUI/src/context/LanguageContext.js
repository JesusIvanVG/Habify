import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations } from '../utils/translations';
import * as Localization from 'expo-localization';

const LanguageContext = createContext();

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
    const [locale, setLocale] = useState('es'); // Default to Spanish

    useEffect(() => {
        loadLanguage();
    }, []);

    const loadLanguage = async () => {
        try {
            const savedLocale = await AsyncStorage.getItem('user_locale');
            if (savedLocale) {
                setLocale(savedLocale);
            } else {
                // Simple auto-detection could go here
                // const deviceLocale = Localization.locale.split('-')[0];
                // if (['en', 'es'].includes(deviceLocale)) setLocale(deviceLocale);
            }
        } catch (e) {
            console.error("Failed to load language", e);
        }
    };

    const changeLanguage = async (newLocale) => {
        try {
            await AsyncStorage.setItem('user_locale', newLocale);
            setLocale(newLocale);
        } catch (e) {
            console.error("Failed to save language", e);
        }
    };

    // Helper to get text
    const t = (key) => {
        return translations[locale][key] || key;
    };

    return (
        <LanguageContext.Provider value={{ locale, changeLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
};
