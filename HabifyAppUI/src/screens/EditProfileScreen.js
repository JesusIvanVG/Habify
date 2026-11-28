import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ArrowLeft, Save } from 'lucide-react-native';
import api from '../api/api';

// Lista de avatares disponibles
const AVATARS = ["👤", "🧑‍🚀", "🦸‍♂️", "🦸‍♀️", "🥷", "🧙‍♂️", "🧛‍♀️", "🤖", "👽", "🦁", "🐯", "🐼", "🦊", "🐶", "🐱", "🦄", "🐲", "💀", "👻", "💩"];

export default function EditProfileScreen({ navigation }) {
  const { user, updateUserData } = useContext(AuthContext);
  const { theme } = useTheme();
  const colors = theme.colors;

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || "👤");
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
        Alert.alert("Error", "Todos los campos son obligatorios");
        return;
    }

    setLoading(true);
    try {
        const res = await api.put('/users/profile', {
            firstName,
            lastName,
            email,
            avatar: selectedAvatar
        });

        await updateUserData(res.data.user);

        Alert.alert("¡Éxito!", "Perfil actualizado correctamente.", [
            { text: "OK", onPress: () => navigation.goBack() }
        ]);

    } catch (error) {
        console.error(error);
        Alert.alert("Error", error.response?.data?.message || "No se pudo actualizar.");
    } finally {
        setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft color={colors.text} size={24} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Editar Perfil</Text>
        <View style={{width: 24}} /> 
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* SECCIÓN AVATAR */}
        <View style={styles.avatarSection}>
            <View style={[styles.currentAvatar, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarText}>{selectedAvatar}</Text>
            </View>
            <Text style={{color: colors.textSecondary, marginTop: 8, marginBottom: 12}}>Elige tu avatar</Text>
            
            <View style={styles.avatarGrid}>
                {AVATARS.map((av) => (
                    <TouchableOpacity 
                        key={av} 
                        onPress={() => setSelectedAvatar(av)}
                        style={[
                            styles.avatarOption, 
                            { 
                                backgroundColor: selectedAvatar === av ? colors.primary + '40' : colors.card,
                                borderColor: selectedAvatar === av ? colors.primary : colors.border 
                            }
                        ]}
                    >
                        <Text style={{fontSize: 24}}>{av}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>

        <View style={styles.form}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>NOMBRE</Text>
            <TextInput 
                style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                value={firstName}
                onChangeText={setFirstName}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>APELLIDO</Text>
            <TextInput 
                style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                value={lastName}
                onChangeText={setLastName}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL</Text>
            <TextInput 
                style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />
        </View>

        <TouchableOpacity 
            style={[styles.saveBtn, { backgroundColor: colors.primary }]} 
            onPress={handleSave}
            disabled={loading}
        >
            {loading ? <ActivityIndicator color="#FFF" /> : (
                <>
                    <Save color="#FFF" size={20} style={{marginRight: 8}} />
                    <Text style={styles.saveBtnText}>GUARDAR CAMBIOS</Text>
                </>
            )}
        </TouchableOpacity>
        
        <View style={{height: 40}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  backBtn: { padding: 8 },
  content: { padding: 24 },
  
  avatarSection: { alignItems: 'center', marginBottom: 32 },
  currentAvatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  avatarText: { fontSize: 40 },
  
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  avatarOption: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', borderWidth: 2 },

  form: { gap: 16 },
  label: { fontSize: 12, fontWeight: 'bold', letterSpacing: 1, marginBottom: 4 },
  input: { padding: 16, borderRadius: 12, borderWidth: 1, fontSize: 16 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 16, marginTop: 32 },
  saveBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 }
});