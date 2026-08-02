import axiosClient from './axiosClient.js';

export const couponApi = {
  getCoupons: () => {
    return axiosClient.get('/coupons');
  },
  createCoupon: (data) => {
    return axiosClient.post('/coupons', data);
  },
  updateCoupon: (id, data) => {
    return axiosClient.put(`/coupons/${id}`, data);
  },
  deleteCoupon: (id) => {
    return axiosClient.delete(`/coupons/${id}`);
  },
  validateCoupon: (code, orderSubtotal) => {
    return axiosClient.post('/coupons/validate', { code, orderSubtotal });
  },
};

