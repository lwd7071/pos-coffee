import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockApi } from '../api/stockApi.js';

export function useStockImports() {
  return useQuery({
    queryKey: ['stock', 'imports'],
    queryFn: async () => {
      const response = await stockApi.getStockImports();
      return response.data;
    }
  });
}

export function useCreateStockImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const response = await stockApi.createStockImport(data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock', 'imports'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });
}

export function useStockAdjustments() {
  return useQuery({
    queryKey: ['stock', 'adjustments'],
    queryFn: async () => {
      const response = await stockApi.getStockAdjustments();
      return response.data;
    }
  });
}

export function useCreateStockAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const response = await stockApi.createStockAdjustment(data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock', 'adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });
}
