import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading } = useContext(AuthContext);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("Error", "Por favor ingresa usuario y contraseña");
      return;
    }
    const result = await login(username, password);
    if (!result.success) {
      Alert.alert("Falló el inicio de sesión", result.message);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#312E81', '#000000']} style={styles.background} />
      <View style={styles.content}>
        
        {/* LOGO RHABBIT */}
        <View style={styles.logoContainer}>
            <Image 
                source={require('../../assets/rhabbit_logo.png')} 
                style={styles.logo} 
                resizeMode="contain" 
            />
        </View>

        <Text style={styles.title}>RHABBIT</Text>
        <Text style={styles.subtitle}>Inicio de Sesión</Text>
        
        <View style={styles.form}>
          <TextInput 
            style={styles.input} 
            placeholder="Usuario" 
            placeholderTextColor="#6B7280"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
          <TextInput 
            style={styles.input} 
            placeholder="Contraseña" 
            placeholderTextColor="#6B7280"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          
          <TouchableOpacity style={{alignSelf: 'flex-end'}} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>ENTRAR</Text>}
          </TouchableOpacity>

          <View style={styles.registerContainer}>
             <Text style={{color: '#9CA3AF'}}>¿No tienes cuenta? </Text>
             <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerLink}>Regístrate aquí</Text>
             </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  background: { position: 'absolute', left: 0, right: 0, top: 0, height: '100%' },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  
  logoContainer: { alignItems: 'center', marginBottom: 10 },
  logo: { width: 160, height: 160 },

  title: { fontSize: 40, fontWeight: '900', color: '#818CF8', textAlign: 'center', marginBottom: 4, letterSpacing: 2 },
  subtitle: { fontSize: 20, fontWeight: 'bold', color: '#FFF', textAlign: 'center', marginBottom: 30, letterSpacing: 1 },
  form: { gap: 20 },
  input: { backgroundColor: '#1F2937', padding: 16, borderRadius: 16, color: '#FFF', fontSize: 16, borderWidth: 1, borderColor: '#374151' },
  button: { backgroundColor: '#4F46E5', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  
  forgotText: { color: '#818CF8', fontWeight: '600' },
  registerContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  registerLink: { color: '#4F46E5', fontWeight: 'bold' }
});