import api, { ensureCsrfToken, unwrapData } from './api';
import type { ApiEnvelope, Customer, LoginRequest, RegisterRequest } from '../types';

export interface BackendCustomerDTO {
  id?: string | number;
  customerId?: string | number;
  name?: string;
  fullName?: string;
  email: string;
  role?: string;
  phone?: string;
  preferredCity?: string;
  preferredArea?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function mapBackendCustomer(raw: BackendCustomerDTO): Customer {
  return {
    id: String(raw.id ?? raw.customerId ?? ''),
    fullName: raw.fullName ?? raw.name ?? raw.email,
    email: raw.email,
    role: raw.role,
    phone: raw.phone,
    preferredCity: raw.preferredCity,
    preferredArea: raw.preferredArea,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export const authService = {
  async register(payload: RegisterRequest): Promise<Customer> {
    const request = {
      name: payload.fullName,
      email: payload.email,
      password: payload.password,
    };

    const response = await api.post<BackendCustomerDTO | ApiEnvelope<BackendCustomerDTO>>(
      '/auth/register',
      request,
    );
    await ensureCsrfToken(true);
    return mapBackendCustomer(unwrapData(response.data));
  },

  async login(payload: LoginRequest): Promise<Customer> {
    const response = await api.post<BackendCustomerDTO | ApiEnvelope<BackendCustomerDTO>>(
      '/auth/login',
      payload,
    );
    await ensureCsrfToken(true);
    return mapBackendCustomer(unwrapData(response.data));
  },

  async logout(): Promise<void> {
    await ensureCsrfToken();
    await api.post('/auth/logout');
  },

  async getCurrentUser(): Promise<Customer> {
    const response = await api.get<BackendCustomerDTO | ApiEnvelope<BackendCustomerDTO>>(
      '/auth/me',
    );
    return mapBackendCustomer(unwrapData(response.data));
  },
};
