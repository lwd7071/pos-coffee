import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cashApi } from '../api/cashApi.js';

export function useCashTransactions() {
  return useQuery({
    queryKey: ['cash', 'transactions'],
    queryFn: async () => {
      const response = await cashApi.getCashTransactions();
      return response.data;
    }
  });
}

export function useCreateCashTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const response = await cashApi.createCashTransaction(data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['cash', 'summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });
}

export function useCashSummary() {
  return useQuery({
    queryKey: ['cash', 'summary'],
    queryFn: async () => {
      const response = await cashApi.getCashTransactionsSummary();
      return response.data;
    }
  });
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: ['cash', 'expense-categories'],
    queryFn: async () => {
      const response = await cashApi.getExpenseCategories();
      return response.data;
    }
  });
}
