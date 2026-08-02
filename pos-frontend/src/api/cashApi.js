import axiosClient from './axiosClient.js';

export const cashApi = {
  getCashTransactions: async () => {
    return axiosClient.get('/cash-transactions');
  },
  createCashTransaction: async (data) => {
    return axiosClient.post('/cash-transactions', data);
  },
  getCashTransactionsSummary: async () => {
    return axiosClient.get('/cash-transactions/summary');
  },
  getExpenseCategories: async () => {
    return axiosClient.get('/cash-transactions/expense-categories');
  }
};
