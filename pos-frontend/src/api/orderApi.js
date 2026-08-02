import axiosClient from './axiosClient.js';

export const orderApi = {
  createOrder: (orderData) => {
    return axiosClient.post('/orders', orderData);
  },
  getOrders: (params) => {
    const queryParams = Object.fromEntries(
      Object.entries(params ?? {}).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined
      )
    );
    return axiosClient.get('/orders', { params: queryParams });
  },
  getOrder: (id) => {
    return axiosClient.get(`/orders/${id}`);
  },
  updateOrderStatus: (id, status) => {
    return axiosClient.patch(`/orders/${id}/status`, { status });
  },
};
