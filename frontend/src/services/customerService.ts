import api, { unwrapData } from './api';
import type { ApiEnvelope, Customer, UpdateProfileRequest } from '../types';

export const customerService = {
  async getProfile(): Promise<Customer> {
    const response = await api.get<Customer | ApiEnvelope<Customer>>('/customers/me');
    return unwrapData(response.data);
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<Customer> {
    const response = await api.put<Customer | ApiEnvelope<Customer>>('/customers/me', payload);
    return unwrapData(response.data);
  },
};
