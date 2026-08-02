import axiosClient from './axiosClient.js';

export const paymentAccountApi = {
  getPaymentAccounts: (params) => axiosClient.get('/payment-accounts', { params }),
  getActivePaymentAccounts: (type) => axiosClient.get('/payment-accounts/active', {
    params: type ? { type } : undefined,
  }),
  createPaymentAccount: (formData) => axiosClient.post('/payment-accounts', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  updatePaymentAccount: (id, formData) => axiosClient.put(`/payment-accounts/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deletePaymentAccount: (id) => axiosClient.delete(`/payment-accounts/${id}`),
};
