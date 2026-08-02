import axiosClient from './axiosClient.js';

export const ingredientApi = {
  getIngredients: async () => {
    return axiosClient.get('/ingredients');
  },
  getLowStockIngredients: async () => {
    return axiosClient.get('/ingredients/low-stock');
  },
  createIngredient: async (data) => {
    return axiosClient.post('/ingredients', data);
  },
  updateIngredient: async (id, data) => {
    return axiosClient.put(`/ingredients/${id}`, data);
  },
  deleteIngredient: async (id) => {
    return axiosClient.delete(`/ingredients/${id}`);
  }
};

