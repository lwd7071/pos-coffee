import axiosClient from './axiosClient.js';

const compactParams = (params = {}) => Object.fromEntries(
  Object.entries(params).filter(([, value]) =>
    value !== '' && value !== null && value !== undefined
  )
);

export const reviewApi = {
  createReview: (orderId, review) =>
    axiosClient.post(`/orders/${orderId}/review`, review),

  getReviews: (params) =>
    axiosClient.get('/admin/reviews', { params: compactParams(params) }),

  getAnalytics: (params) =>
    axiosClient.get('/admin/reviews/analytics', { params: compactParams(params) }),
};