import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  InitiatePaymentRequest,
  InitiatePaymentResponse,
  PaymentDetailsResponse,
  ProcessPaymentRequest,
  ProcessPaymentResponse,
} from '../types';

export const paymentService = {
  async initiatePayment(payload: InitiatePaymentRequest): Promise<InitiatePaymentResponse> {
    const numericId = Number(payload.bookingId);
    const response = await api.post<
      InitiatePaymentResponse | ApiEnvelope<InitiatePaymentResponse>
    >('/payments/initiate', {
      bookingId: Number.isNaN(numericId) ? payload.bookingId : numericId,
    });
    const data = unwrapData(response.data);
    return {
      ...data,
      paymentId: String(data.paymentId),
      bookingId: String(data.bookingId),
    };
  },

  async processPayment(
    paymentId: string,
    payload: ProcessPaymentRequest,
  ): Promise<ProcessPaymentResponse> {
    const response = await api.post<
      ProcessPaymentResponse | ApiEnvelope<ProcessPaymentResponse>
    >(`/payments/${paymentId}/process`, payload);
    const data = unwrapData(response.data);
    return {
      ...data,
      paymentId: String(data.paymentId),
      bookingId: String(data.bookingId),
      ticketId: data.ticketId !== undefined && data.ticketId !== null ? String(data.ticketId) : undefined,
    };
  },

  async getPayment(paymentId: string): Promise<PaymentDetailsResponse> {
    const response = await api.get<
      PaymentDetailsResponse | ApiEnvelope<PaymentDetailsResponse>
    >(`/payments/${paymentId}`);
    const data = unwrapData(response.data);
    return {
      ...data,
      paymentId: String(data.paymentId),
      bookingId: String(data.bookingId),
    };
  },
};
