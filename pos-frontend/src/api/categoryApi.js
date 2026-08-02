import axiosClient from './axiosClient.js';

export const categoryApi = {
  getCategories: () => {
    return axiosClient.get('/categories');
  },
  createCategory: (data) => {
    return axiosClient.post('/categories', data);
  },
  updateCategory: (id, data) => {
    return axiosClient.put(`/categories/${id}`, data);
  },
  deleteCategory: (id) => {
    return axiosClient.delete(`/categories/${id}`);
  },
};

