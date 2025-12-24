import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config/config.js';
import { handleSocketEvents } from './handlers/socketHandler.js';

const app = express();
app.use(cors({
    origin: config.corsOrigin,
    methods: ["GET", "POST"],
    credentials: true
}));

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: config.corsOrigin,
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Initialize modular socket event handlers
handleSocketEvents(io);

// Basic health check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date() });
});

httpServer.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
});
