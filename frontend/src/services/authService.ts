import api, { unwrapData } from './api';
import type { ApiEnvelope, Customer, LoginRequest, RegisterRequest } from '../types';

export const authService = {
  async register(payload: RegisterRequest): Promise<Customer> {
    const response = await api.post<Customer | ApiEnvelope<Customer>>('/auth/register', payload);
    return unwrapData(response.data);
  },

  async login(payload: LoginRequest): Promise<Customer> {
    const response = await api.post<Customer | ApiEnvelope<Customer>>('/auth/login', payload);
    return unwrapData(response.data);
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async getCurrentUser(): Promise<Customer> {
    const response = await api.get<Customer | ApiEnvelope<Customer>>('/auth/me');
    return unwrapData(response.data);
  },
};
