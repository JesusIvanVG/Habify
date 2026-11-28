import axios from 'axios';
import { Platform } from 'react-native';

// URL de la API:
// En desarrollo: Usa tu IP local o 10.0.2.2 (emulador)
// En producción (AWS): Coloca la URL pública que te dé AWS (App Runner / EC2 / Beanstalk)
const PROD_API_URL = ''; // Ej: 'https://habify-api.us-east-1.awsapprunner.com/api'

const DEV_API_URL = Platform.OS === 'android' 
  ? 'http://10.0.2.2:5000/api' 
  : 'http://localhost:5000/api';

const API_URL = PROD_API_URL || DEV_API_URL;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export default api;