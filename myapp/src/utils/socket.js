import { io } from 'socket.io-client';

const socketURL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const initSocket = () => {
    if (!socket) {
        socket = io(socketURL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socket.on('connect', () => {
            console.log("Connected to server:", socket.id);
        });

        socket.on('disconnect', (reason) => {
            console.warn("Disconnected from server:", reason);
        });

        socket.on('connect_error', (error) => {
            console.error("Connection error:", error.message);
        });
    }
    return socket;
};

export const getSocket = () => {
    if (!socket) {
        return initSocket();
    }
    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export default getSocket;
