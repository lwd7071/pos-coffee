import axiosClient from './axiosClient.js';

export const addressApi = {
  getAddresses: () => {
    return axiosClient.get('/addresses');
  },
  createAddress: (data) => {
    return axiosClient.post('/addresses', data);
  },
  updateAddress: (id, data) => {
    return axiosClient.put(`/addresses/${id}`, data);
  },
  setDefaultAddress: (id) => {
    return axiosClient.patch(`/addresses/${id}/default`);
  },
  deleteAddress: (id) => {
    return axiosClient.delete(`/addresses/${id}`);
  },
};
