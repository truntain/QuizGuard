import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth-store';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, '');

export function createAuthSocket(): Socket {
  const token = useAuthStore.getState().accessToken;
  return io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });
}

