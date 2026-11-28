import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext'; // [NEW]
import { useNavigation } from '@react-navigation/native';
import { LogOut, Moon, Sun, User, Shield, Bell, ChevronRight, Info, Globe } from 'lucide-react-native';

export default function ProfileScreen() {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme, isDark } = useTheme();
  const { t, locale, changeLanguage } = useLanguage(); // [NEW]
  const colors = theme.colors;
  const navigation = useNavigation();

  const handleLogout = () => {
    Alert.alert(
      t('logout'), t('logout') + "?",
      [{ text: t('cancel'), style: "cancel" }, { text: t('logout'), style: "destructive", onPress: logout }]
    );
  };

  const toggleLanguage = () => {
    const newLang = locale === 'es' ? 'en' : 'es';
    changeLanguage(newLang);
  };

  const SettingItem = ({ icon: Icon, label, value, onPress, isSwitch, switchValue, onSwitch }) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      disabled={isSwitch}
    >
      <View style={styles.settingLeft}>
        <View style={[styles.iconBg, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
          <Icon size={20} color={colors.primary} />
        </View>
        <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
      </View>

      {isSwitch ? (
        <Switch
          value={switchValue} onValueChange={onSwitch}
          trackColor={{ false: "#767577", true: colors.primary }}
          thumbColor={switchValue ? "#fff" : "#f4f3f4"}
        />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {value && <Text style={{ color: colors.textSecondary, marginRight: 8 }}>{value}</Text>}
          <ChevronRight size={20} color={colors.textSecondary} />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>

        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('profile')}</Text>

        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {user?.avatar || user?.firstName?.charAt(0) || "U"}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.name, { color: colors.text }]}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={[styles.username, { color: colors.primary }]}>@{user?.username}</Text>
            <Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email}</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('settings').toUpperCase()}</Text>

        <SettingItem
          icon={Globe}
          label={t('language')}
          value={locale === 'es' ? "Español" : "English"}
          onPress={toggleLanguage}
        />

        <SettingItem
          icon={isDark ? Moon : Sun}
          label={t('theme')}
          value={isDark ? t('themeDark') : t('themeLight')}
          onPress={toggleTheme}
        />

        <SettingItem
          icon={Bell}
          label="Notificaciones"
          value="On"
          onPress={() => { }}
        />

        <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginTop: 24 }]}>CUENTA</Text>

        <SettingItem
          icon={User}
          label={t('editProfile')}
          onPress={() => navigation.navigate('EditProfile')}
        />

        <SettingItem
          icon={Shield}
          label="Privacidad"
          onPress={() => { }}
        />

        <SettingItem
          icon={Info}
          label="Versión"
          value="2.0.0"
          onPress={() => { }}
        />

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <LogOut size={20} color="#EF4444" />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 20 },

  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 20, borderWidth: 1, marginBottom: 30 },
  avatar: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { color: '#FFF', fontSize: 30, fontWeight: 'bold' },
  profileInfo: { flex: 1 },
  name: { fontSize: 18, fontWeight: 'bold' },
  username: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  email: { fontSize: 12 },

  sectionTitle: { fontSize: 12, fontWeight: 'bold', marginBottom: 10, letterSpacing: 1 },

  settingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  settingLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBg: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  settingLabel: { fontSize: 16, fontWeight: '500' },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 30, padding: 16, borderRadius: 16, backgroundColor: 'rgba(239, 68, 68, 0.1)' },
  logoutText: { color: '#EF4444', fontWeight: 'bold', marginLeft: 8, fontSize: 16 },
});