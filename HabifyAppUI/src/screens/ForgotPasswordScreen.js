import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  Image 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from 'lucide-react-native';
import api from '../api/api';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email.trim() || !newPassword.trim()) {
      Alert.alert("Faltan datos", "Por favor ingresa tu correo y la nueva contraseña.");
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, newPassword });
      Alert.alert("¡Éxito!", "Tu contraseña ha sido actualizada.", [
          { text: "Ir a Login", onPress: () => navigation.navigate('Login') }
      ]);
    } catch (error) {
      Alert.alert("Error", error.response?.data?.message || "No se pudo restablecer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#312E81', '#000000']} style={styles.background} />
      
      <View style={styles.content}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft color="#FFF" size={28} />
        </TouchableOpacity>

        <View style={{alignItems: 'center', marginBottom: 20}}>
            <Image 
                source={require('../../assets/rhabbit_logo.png')} 
                style={{ width: 140, height: 140 }} 
                resizeMode="contain" 
            />
        </View>

        <Text style={styles.title}>RECUPERAR</Text>
        <Text style={styles.subtitle}>Restablece tu acceso</Text>
        
        <View style={styles.form}>
          <Text style={styles.label}>Correo Electrónico</Text>
          <TextInput 
            style={styles.input} 
            placeholder="ejemplo@correo.com" 
            placeholderTextColor="#6B7280"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Nueva Contraseña</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Mínimo 6 caracteres" 
            placeholderTextColor="#6B7280"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.button} onPress={handleReset} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>CAMBIAR CONTRASEÑA</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  background: { position: 'absolute', left: 0, right: 0, top: 0, height: '100%' },
  content: { flex: 1, padding: 24, paddingTop: 60 },
  backBtn: { marginBottom: 10 },
  
  title: { fontSize: 32, fontWeight: '900', color: '#818CF8', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 18, color: '#9CA3AF', marginBottom: 30, textAlign: 'center' },
  
  form: { gap: 16 },
  label: { color: '#FFF', fontWeight: 'bold', marginLeft: 4 },
  input: { backgroundColor: '#1F2937', padding: 16, borderRadius: 16, color: '#FFF', fontSize: 16, borderWidth: 1, borderColor: '#374151' },
  
  button: { backgroundColor: '#4F46E5', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});