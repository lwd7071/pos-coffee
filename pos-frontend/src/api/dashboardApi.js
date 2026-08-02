import axiosClient from './axiosClient.js';

export const dashboardApi = {
  getOverview: async () => {
    return axiosClient.get('/dashboard/overview');
  },
  
  getRevenue: async (params) => {
    return axiosClient.get('/dashboard/revenue', { params });
  },
  
  getTopProducts: async (params) => {
    return axiosClient.get('/dashboard/top-products', { params });
  }
};
