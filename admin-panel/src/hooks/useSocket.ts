import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { dashboardKeys } from './useDashboard';
import { DashboardStats } from '@/types';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Singleton socket instance + single shared listener registration
let globalSocket: Socket | null = null;
let globalSocketToken: string | null = null;
let connectionCount = 0;
let listenersAttached = false;
let activeQueryClient: QueryClient | null = null;
const connectionSubscribers = new Set<(connected: boolean) => void>();

function attachGlobalListeners(socket: Socket) {
    if (listenersAttached) return;
    listenersAttached = true;

    socket.on('connect', () => {
        connectionSubscribers.forEach((cb) => cb(true));
    });

    socket.on('disconnect', () => {
        connectionSubscribers.forEach((cb) => cb(false));
    });

    socket.on('dashboard-stats', (data: DashboardStats) => {
        activeQueryClient?.setQueryData(dashboardKeys.stats(), data);
    });

    socket.on('invalidate', (data: { keys: string[] }) => {
        if (data.keys && Array.isArray(data.keys)) {
            activeQueryClient?.invalidateQueries({ queryKey: data.keys });
        }
    });

    socket.on('connect_error', (error: Error) => {
        if (error.message !== 'Unauthorized') {
            console.error('Socket error:', error.message);
        }
        connectionSubscribers.forEach((cb) => cb(false));
    });
}

export function useSocket() {
    const [isConnected, setIsConnected] = useState(false);
    const socketRef = useRef<Socket | null>(null);
    const queryClient = useQueryClient();
    activeQueryClient = queryClient;

    useEffect(() => {
        const token = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
        if (!token) {
            setIsConnected(false);
            return;
        }

        connectionCount++;
        connectionSubscribers.add(setIsConnected);

        // Recreate socket when auth token changed.
        if (globalSocket && globalSocketToken !== token) {
            globalSocket.disconnect();
            globalSocket = null;
            globalSocketToken = null;
            listenersAttached = false;
        }

        if (!globalSocket) {
            globalSocket = io(SOCKET_URL, {
                withCredentials: true,
                auth: { token },
                transports: ['websocket', 'polling'],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
            });
            globalSocketToken = token;
        }

        const socket = globalSocket;
        socketRef.current = socket;
        attachGlobalListeners(socket);

        if (socket.connected) {
            setIsConnected(true);
        }

        return () => {
            connectionCount--;
            connectionSubscribers.delete(setIsConnected);

            if (connectionCount === 0) {
                socket.disconnect();
                globalSocket = null;
                globalSocketToken = null;
                listenersAttached = false;
            }
        };
    }, []);

    return {
        socket: socketRef.current,
        isConnected,
    };
}
