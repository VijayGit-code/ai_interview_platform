import { ReactNode, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { clearSession, markBootstrapped, setSession } from '@/store/authSlice';
import { refreshSession, registerAuthHandlers, setAccessToken } from '@/api/client';
import type { User } from '@/lib/types';

/** On first load, try to restore the session using the httpOnly refresh cookie. */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const ready = useAppSelector((s) => s.auth.bootstrapped);

  useEffect(() => {
    registerAuthHandlers({
      onFailure: () => dispatch(clearSession()),
      onRefreshed: (token, user) => dispatch(setSession({ token, user: user as User })),
    });
    refreshSession().catch(() => { setAccessToken(null); dispatch(markBootstrapped()); });
  }, [dispatch]);

  if (!ready) return <div className="grid min-h-screen place-items-center gradient-bg"><div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  return <>{children}</>;
}
