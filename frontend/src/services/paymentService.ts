import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  CreatePaymentOrderRequest,
  PaymentOrderResponse,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
} from '../types';

export const paymentService = {
  async createPaymentOrder(payload: CreatePaymentOrderRequest): Promise<PaymentOrderResponse> {
    const response = await api.post<PaymentOrderResponse | ApiEnvelope<PaymentOrderResponse>>(
      '/payments/orders',
      payload,
    );
    return unwrapData(response.data);
  },

  async verifyPayment(payload: VerifyPaymentRequest): Promise<VerifyPaymentResponse> {
    const response = await api.post<VerifyPaymentResponse | ApiEnvelope<VerifyPaymentResponse>>(
      '/payments/verify',
      payload,
    );
    return unwrapData(response.data);
  },
};
