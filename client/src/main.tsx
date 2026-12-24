import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChakraProvider } from '@chakra-ui/react';
import { routeTree } from './routeTree.gen';
import { system } from './theme';
import { AppToaster } from './atoms/Toaster/Toaster.tsx';

if (import.meta.env.DEV) {
  // eslint-disable-next-line import/no-extraneous-dependencies -- dev-only tool, never bundled in production
  import('@locator/runtime').then(({ setup }) => setup());
}

const queryClient = new QueryClient();
const router = createRouter({ routeTree, context: { queryClient }, scrollRestoration: true });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('root')!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <ChakraProvider value={system}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
        <AppToaster />
      </ChakraProvider>
    </StrictMode>,
  );
}
