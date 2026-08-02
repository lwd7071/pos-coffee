import React, { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from './components/ui/sonner.jsx';
import { router } from './routes/index.jsx';
import RouteErrorBoundary from './components/common/RouteErrorBoundary.jsx';

// Initialize React Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouteErrorBoundary>
        <Suspense
          fallback={(
            <div role="status" className="flex min-h-[50vh] items-center justify-center text-sm text-coffee-light">
              Đang tải trang...
            </div>
          )}
        >
          <RouterProvider router={router} />
        </Suspense>
      </RouteErrorBoundary>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  );
}

export default App;
