import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderApi } from '../api/orderApi.js';

export function useOrders(filters) {
  return useQuery({
    queryKey: ['orders', filters],
    queryFn: async () => {
      const response = await orderApi.getOrders(filters);

      return response.data;
    },
  });
}

export function useOrder(id) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: async () => {
      const response = await orderApi.getOrder(id);
      return response.data;
    },
    enabled: !!id,
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }) => {
      const response = await orderApi.updateOrderStatus(id, status);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['orders', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['tables'] }); // Table status might have updated
    },
  });
}
