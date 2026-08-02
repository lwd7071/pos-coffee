import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentAccountApi } from '../api/paymentAccountApi.js';

export function usePaymentAccounts(params) {
  return useQuery({
    queryKey: ['paymentAccounts', params],
    queryFn: async () => (await paymentAccountApi.getPaymentAccounts(params)).data,
  });
}

export function useActivePaymentAccounts(type) {
  return useQuery({
    queryKey: ['paymentAccounts', 'active', type || 'all'],
    queryFn: async () => {
      const response = await paymentAccountApi.getActivePaymentAccounts(type);
      return Array.isArray(response?.data) ? response.data : [];
    },
  });
}

export function useActivePaymentAccount(type) {
  const query = useActivePaymentAccounts(type);
  return { ...query, data: query.data?.find(account => account.type === type) ?? null };
}

export function useCreatePaymentAccount() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: formData => paymentAccountApi.createPaymentAccount(formData), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['paymentAccounts'] }) });
}
export function useUpdatePaymentAccount() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: ({ id, formData }) => paymentAccountApi.updatePaymentAccount(id, formData), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['paymentAccounts'] }) });
}
export function useDeletePaymentAccount() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: id => paymentAccountApi.deletePaymentAccount(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['paymentAccounts'] }) });
}
