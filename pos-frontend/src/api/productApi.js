import axiosClient from './axiosClient.js';

export const productApi = {
  getProducts: (params) => {
    return axiosClient.get('/products', { params });
  },
  getProduct: (id) => {
    return axiosClient.get(`/products/${id}`);
  },
  getProductRecipe: (id) => {
    return axiosClient.get(`/products/${id}/ingredients`);
  },
  createProduct: (formData) => {
    return axiosClient.post('/products', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  updateProduct: (id, formData) => {
    return axiosClient.put(`/products/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  deleteProduct: (id) => {
    return axiosClient.delete(`/products/${id}`);
  },
};
