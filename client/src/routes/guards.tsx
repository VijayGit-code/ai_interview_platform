import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/store';
import type { Role } from '@/lib/types';

export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const user = useAppSelector((s) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return <Outlet />;
}

export function GuestRoute() {
  const user = useAppSelector((s) => s.auth.user);
  return user ? <Navigate to="/app" replace /> : <Outlet />;
}
