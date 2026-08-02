import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi } from '../api/productApi.js';

export function useProducts(params) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const queryParams = typeof params === 'object' ? params : { categoryId: params };
      const response = await productApi.getProducts(queryParams);
      return response.data;
    },
  });
}

export function useProduct(id) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await productApi.getProduct(id);
      return response.data;
    },
    enabled: !!id,
  });
}

export function useProductRecipe(id, enabled = true) {
  return useQuery({
    queryKey: ['products', id, 'recipe'],
    queryFn: async () => {
      const response = await productApi.getProductRecipe(id);
      return Array.isArray(response?.data) ? response.data : [];
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData) => productApi.createProduct(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }) => productApi.updateProduct(id, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => productApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
