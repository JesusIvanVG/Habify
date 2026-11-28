import React, { useState, useContext } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator, 
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image
} from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from 'lucide-react-native';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: ''
  });
  
  const { register, loading } = useContext(AuthContext);

  const handleRegister = async () => {
    if (!form.username || !form.email || !form.password) {
      Alert.alert("Faltan datos", "Usuario, Email y Contraseña son obligatorios.");
      return;
    }

    const result = await register(form);
    if (!result.success) {
      Alert.alert("Error en Registro", result.message);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#312E81', '#000000']} style={styles.background} />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft color="#FFF" size={28} />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
              <Image 
                  source={require('../../assets/rhabbit_logo.png')} 
                  style={styles.logo} 
                  resizeMode="contain" 
              />
          </View>

          <Text style={styles.title}>RHABBIT</Text>
          <Text style={styles.subtitle}>Crear Cuenta</Text>

          <View style={styles.form}>
            <View style={styles.row}>
                <TextInput 
                    style={[styles.input, {flex: 1, marginRight: 10}]} 
                    placeholder="Nombre" 
                    placeholderTextColor="#6B7280"
                    value={form.firstName}
                    onChangeText={(t) => setForm({...form, firstName: t})}
                />
                <TextInput 
                    style={[styles.input, {flex: 1}]} 
                    placeholder="Apellido" 
                    placeholderTextColor="#6B7280"
                    value={form.lastName}
                    onChangeText={(t) => setForm({...form, lastName: t})}
                />
            </View>

            <TextInput 
              style={styles.input} 
              placeholder="Usuario (Nick)" 
              placeholderTextColor="#6B7280"
              value={form.username}
              onChangeText={(t) => setForm({...form, username: t})}
              autoCapitalize="none"
            />
            
            <TextInput 
              style={styles.input} 
              placeholder="Correo Electrónico" 
              placeholderTextColor="#6B7280"
              value={form.email}
              onChangeText={(t) => setForm({...form, email: t})}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput 
              style={styles.input} 
              placeholder="Contraseña" 
              placeholderTextColor="#6B7280"
              value={form.password}
              onChangeText={(t) => setForm({...form, password: t})}
              secureTextEntry
            />

            <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.buttonText}>REGISTRARSE</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginLinkContainer}>
                <Text style={{color: '#9CA3AF'}}>¿Ya tienes cuenta? </Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.loginLink}>Inicia Sesión</Text>
                </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  background: { position: 'absolute', left: 0, right: 0, top: 0, height: '100%' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 60 },
  
  backBtn: { position: 'absolute', top: 50, left: 24, zIndex: 10, backgroundColor: 'rgba(255,255,255,0.1)', padding: 8, borderRadius: 12 },
  
  logoContainer: { alignItems: 'center', marginTop: 40 },
  logo: { width: 150, height: 150 },

  title: { fontSize: 32, fontWeight: '900', color: '#818CF8', textAlign: 'center', marginBottom: 4, marginTop: 10, letterSpacing: 2 },
  subtitle: { fontSize: 20, fontWeight: 'bold', color: '#FFF', textAlign: 'center', marginBottom: 20, letterSpacing: 1 },
  
  form: { gap: 16 },
  row: { flexDirection: 'row' },
  
  input: { 
    backgroundColor: '#1F2937', 
    padding: 16, 
    borderRadius: 16, 
    color: '#FFF', 
    fontSize: 16, 
    borderWidth: 1, 
    borderColor: '#374151' 
  },
  
  button: { 
    backgroundColor: '#4F46E5', 
    padding: 18, 
    borderRadius: 16, 
    alignItems: 'center', 
    marginTop: 12,
    elevation: 5
  },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },

  loginLinkContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24, marginBottom: 20 },
  loginLink: { color: '#818CF8', fontWeight: 'bold' }
});