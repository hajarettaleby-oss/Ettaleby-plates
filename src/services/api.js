import axios from 'axios';

const BASE_URL = 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach token
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error?.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// Auth
export const login = (credentials) => api.post('/login', credentials);
export const register = (data) => api.post('/register', data);

// Menu
export const getMenuItems = () => api.get('/menu/items');

// Cart
export const getCart = () => api.get('/cart');
export const addToCart = (data) => api.post('/cart/add', data);
export const updateCartItem = (itemId, data) => api.put(`/cart/update/${itemId}`, data);
export const removeCartItem = (itemId) => api.delete(`/cart/remove/${itemId}`);

// Orders
export const createOrder = (data) => api.post('/orders/create', data);
export const getMyOrders = () => api.get('/orders/my');

export default api;
