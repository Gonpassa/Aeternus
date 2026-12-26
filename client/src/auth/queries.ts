import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import type { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from '@nee3/shared-types';
import { apiClient } from '../api/client.ts';
import { endpoints } from '../api/endpoints.ts';

export const authQueryKey = ['auth', 'me'] as const;

const SIGNED_IN_KEY = 'aeternus.auth.signedIn';

// The server's answer is never cached; this is only the phone's own note of who was signed in at
// the last answer. With no signal it keeps the app open, and the first request with signal says
// whether the session still holds.
const rememberUser = (user: AuthUser | null): void => {
  if (user) localStorage.setItem(SIGNED_IN_KEY, JSON.stringify(user));
  else localStorage.removeItem(SIGNED_IN_KEY);
};

const rememberedUser = (): AuthUser | null => {
  try {
    return JSON.parse(localStorage.getItem(SIGNED_IN_KEY) ?? 'null') as AuthUser | null;
  } catch {
    return null;
  }
};

// The workout plan and open workout are kept by the service worker; a signed-out phone must not
// keep them.
const forgetKeptData = (): void => {
  rememberUser(null);
  globalThis.caches?.delete('aeternus-data');
};

export const authQueryOptions = {
  queryKey: authQueryKey,
  queryFn: async (): Promise<AuthUser | null> => {
    try {
      const { data } = await apiClient.get<AuthResponse>(endpoints.auth.me);
      rememberUser(data.user);
      return data.user;
    } catch (err) {
      if (err instanceof AxiosError && err.response?.status === 401) {
        forgetKeptData();
        return null;
      }
      if (err instanceof AxiosError && !err.response) {
        const user = rememberedUser();
        if (user) return user;
      }
      throw err;
    }
  },
  retry: false,
} as const;

export const useCurrentUser = () => useQuery<AuthUser | null>(authQueryOptions);

export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation<AuthUser, Error, LoginRequest>({
    mutationFn: async (credentials) => {
      const { data } = await apiClient.post<AuthResponse>(endpoints.auth.login, credentials);
      return data.user;
    },
    onSuccess: (user) => {
      rememberUser(user);
      queryClient.setQueryData(authQueryKey, user);
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  return useMutation<AuthUser, Error, RegisterRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<AuthResponse>(endpoints.auth.register, input);
      return data.user;
    },
    onSuccess: (user) => {
      rememberUser(user);
      queryClient.setQueryData(authQueryKey, user);
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await apiClient.post(endpoints.auth.logout);
    },
    onSuccess: () => {
      forgetKeptData();
      queryClient.setQueryData(authQueryKey, null);
    },
    onError: () => {
      // The server may already consider the session gone (e.g. a 401 from
      // an expired session). Either way, the client should stop treating
      // the user as logged in.
      forgetKeptData();
      queryClient.setQueryData(authQueryKey, null);
    },
  });
};
