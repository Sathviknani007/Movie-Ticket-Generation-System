import api, { unwrapData } from './api';
import { BackendCustomerDTO, mapBackendCustomer } from './authService';
import type { ApiEnvelope, Customer, UpdateProfileRequest } from '../types';

export const customerService = {
  async getProfile(): Promise<Customer> {
    const response = await api.get<BackendCustomerDTO | ApiEnvelope<BackendCustomerDTO>>(
      '/customers/me',
    );
    return mapBackendCustomer(unwrapData(response.data));
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<Customer> {
    const request = {
      name: payload.fullName,
    };
    const response = await api.put<BackendCustomerDTO | ApiEnvelope<BackendCustomerDTO>>(
      '/customers/me',
      request,
    );
    return mapBackendCustomer(unwrapData(response.data));
  },
};
