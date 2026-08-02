import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi } from '../api/reviewApi.js';

export const REVIEW_QUERY_KEYS = {
  customerOrders: ['customer-orders'],
  customerOrder: ['customer-order'],
  adminReviews: (filters) => ['admin-reviews', filters],
  adminAnalytics: (filters) => ['admin-review-analytics', filters],
};

const invalidateCustomerReviewState = (queryClient) => Promise.all([
  queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.customerOrders }),
  queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.customerOrder }),
]);

export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, rating, comment }) =>
      reviewApi.createReview(orderId, {
        rating,
        ...(comment !== undefined && { comment }),
      }),
    onSuccess: () => invalidateCustomerReviewState(queryClient),
    onError: (error) => {
      if (error.response?.status === 409) {
        return invalidateCustomerReviewState(queryClient);
      }
      return undefined;
    },
  });
}

export function useAdminReviews(filters) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.adminReviews(filters),
    queryFn: () => reviewApi.getReviews(filters),
  });
}

export function useAdminReviewAnalytics(filters) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.adminAnalytics(filters),
    queryFn: () => reviewApi.getAnalytics(filters),
  });
}
export function useGenerateAdminReviewReport() {
  return useMutation({
    mutationFn: (filters) => reviewApi.getAnalytics({
      ...filters,
      generateReport: true,
    }),
  });
}
