import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Axios instance. Access token lives in memory (Redux); the refresh token is an httpOnly cookie.
 * On 401 we transparently refresh once (single-flight) and replay the original request.
 */
export const api = axios.create({ baseURL: '/api', withCredentials: true });

let accessToken: string | null = null;
let onAuthFailure: () => void = () => undefined;
let onTokenRefreshed: (token: string, user: unknown) => void = () => undefined;

export const setAccessToken = (t: string | null) => { accessToken = t; };
export const getAccessToken = () => accessToken;
export const registerAuthHandlers = (h: { onFailure: () => void; onRefreshed: (t: string, u: unknown) => void }) => {
  onAuthFailure = h.onFailure;
  onTokenRefreshed = h.onRefreshed;
};

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing: Promise<string> | null = null;
export const refreshSession = () => {
  refreshing ??= axios
    .post('/api/auth/refresh', {}, { withCredentials: true })
    .then((r) => {
      const { accessToken: t, user } = r.data.data;
      setAccessToken(t);
      onTokenRefreshed(t, user);
      return t as string;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
};

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthRoute = original?.url?.includes('/auth/');
    if (error.response?.status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        const t = await refreshSession();
        original.headers.Authorization = `Bearer ${t}`;
        return api(original);
      } catch {
        setAccessToken(null);
        onAuthFailure();
      }
    }
    return Promise.reject(error);
  },
);

export const errMsg = (e: unknown): string =>
  (e as AxiosError<{ message?: string }>)?.response?.data?.message ?? (e as Error)?.message ?? 'Something went wrong';
