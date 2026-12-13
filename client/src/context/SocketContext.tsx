import { createContext, ReactNode, useContext, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAppSelector } from '@/store';
import type { Notification } from '@/lib/types';

const SocketContext = createContext<Socket | null>(null);
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }: { children: ReactNode }) {
  const token = useAppSelector((s) => s.auth.token);
  const qc = useQueryClient();
  const ref = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;
    const socket = io('/', { auth: { token }, transports: ['websocket', 'polling'] });
    ref.current = socket;
    socket.on('notification:new', (n: Notification) => {
      toast(n.title, { description: n.message });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['applications'] });
    });
    return () => { socket.disconnect(); ref.current = null; };
  }, [token, qc]);

  return <SocketContext.Provider value={ref.current}>{children}</SocketContext.Provider>;
}
