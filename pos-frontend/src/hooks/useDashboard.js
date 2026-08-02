import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/dashboardApi.js';

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: async () => {
      const response = await dashboardApi.getOverview();
      return response.data;
    }
  });
}

export function useDashboardRevenue(params) {
  return useQuery({
    queryKey: ['dashboard', 'revenue', params],
    queryFn: async () => {
      const response = await dashboardApi.getRevenue(params);
      return response.data;
    }
  });
}

export function useDashboardTopProducts(params) {
  return useQuery({
    queryKey: ['dashboard', 'top-products', params],
    queryFn: async () => {
      const response = await dashboardApi.getTopProducts(params);
      return response.data;
    }
  });
}
