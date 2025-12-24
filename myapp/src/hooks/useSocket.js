import { useEffect, useRef } from 'react';
import { getSocket } from '../utils/socket';

export const useSocket = (isLoggedIn, handlers) => {
    const socketRef = useRef(null);

    useEffect(() => {
        if (!isLoggedIn) return;

        const socket = getSocket();
        socketRef.current = socket;

        // Register handlers dynamically
        Object.entries(handlers).forEach(([event, handler]) => {
            socket.on(event, handler);
        });

        return () => {
            Object.entries(handlers).forEach(([event, handler]) => {
                socket.off(event, handler);
            });
        };
    }, [isLoggedIn, handlers]);

    return socketRef.current;
};
