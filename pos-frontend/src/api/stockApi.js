import axiosClient from './axiosClient.js';

export const stockApi = {
  getStockImports: async () => {
    return axiosClient.get('/stock/imports');
  },
  createStockImport: async (data) => {
    return axiosClient.post('/stock/imports', data);
  },
  getStockAdjustments: async () => {
    return axiosClient.get('/stock/adjustments');
  },
  createStockAdjustment: async (data) => {
    return axiosClient.post('/stock/adjustments', data);
  }
};
