import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { ingredientApi } from '../api/ingredientApi.js';

export function useIngredients() {
  return useQuery({
    queryKey: ['ingredients'],
    queryFn: async () => {
      const response = await ingredientApi.getIngredients();
      return response.data;
    }
  });
}

export function useLowStockIngredients() {
  return useQuery({
    queryKey: ['ingredients', 'low-stock'],
    queryFn: async () => {
      const response = await ingredientApi.getLowStockIngredients();
      return response.data;
    }
  });
}

export function useCreateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => ingredientApi.createIngredient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
}

export function useUpdateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => ingredientApi.updateIngredient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
}

export function useDeleteIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => ingredientApi.deleteIngredient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
}

