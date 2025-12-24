import { roomService } from '../services/roomService.js';

export const handleSocketEvents = (io) => {
    // Helper to handle leaving rooms
    const handleLeave = (socket) => {
        const affected = roomService.leaveRoom(socket.id);
        affected.forEach(({ roomId, room, leftUser }) => {
            socket.leave(roomId);
            socket.to(roomId).emit('user-left-room', {
                userName: leftUser.userName,
                users: room.users,
                roomId: roomId,
                ownerId: room.creator
            });
            socket.emit('room-left');
        });
    };

    io.on("connection", (socket) => {
        console.log(`User connected: ${socket.id}`);

        socket.on('create-room', (data) => {
            // Enforce single room: leave properly before creating new
            handleLeave(socket);

            const { userName, roomId } = data;
            const room = roomService.createRoom(userName, socket.id, roomId);

            if (!room) {
                return socket.emit('room-error', { message: 'Room ID already exists' });
            }

            socket.join(room.id);
            socket.emit('room-created', {
                roomId: room.id,
                users: room.users,
                ownerId: room.creator
            });
            console.log(`Room created: ${room.id} by ${userName}`);
        });

        socket.on('join-room', (data) => {
            // Enforce single room: leave properly before joining new
            handleLeave(socket);

            const { userName, roomId } = data;
            const result = roomService.joinRoom(roomId, userName, socket.id);

            if (result.error) {
                return socket.emit('room-error', { message: result.error });
            }

            socket.join(roomId);
            socket.emit('room-joined', {
                roomId: roomId,
                users: result.room.users,
                isCreator: result.room.creator === socket.id,
                ownerId: result.room.creator
            });

            socket.to(roomId).emit('user-joined-room', {
                userName: result.user.userName,
                users: result.room.users,
                ownerId: result.room.creator
            });
            console.log(`${userName} joined room: ${roomId}`);
        });

        socket.on('start-competition', (data) => {
            const { roomId } = data;
            const result = roomService.startCompetition(roomId, socket.id);

            if (result.error) {
                return socket.emit('room-error', { message: result.error });
            }

            io.to(roomId).emit('competition-started', {
                text: result.text,
                users: result.room.users,
                roomId: roomId
            });

            // Initial leaderboard
            io.to(roomId).emit('leaderboard-update', result.room.users.map((u, i) => ({
                position: i + 1,
                userName: u.userName,
                wpm: 0,
                accuracy: 100,
                status: 'typing'
            })));
        });

        socket.on('typing-progress', (data) => {
            const { roomId, wpm, accuracy } = data;
            const room = roomService.updateProgress(roomId, socket.id, wpm, accuracy);
            if (room) {
                io.to(roomId).emit('leaderboard-update', room.users);
            }
        });

        socket.on('typing-complete', (data) => {
            const { roomId, wpm, accuracy } = data;
            const result = roomService.completeUser(roomId, socket.id, wpm, accuracy);

            if (result) {
                io.to(roomId).emit('leaderboard-update', result.room.users);
                if (result.allFinished) {
                    io.to(roomId).emit('competition-finished', {
                        leaderboard: result.room.users,
                        roomId: roomId
                    });
                }
            }
        });

        socket.on('leave-room', (data) => {
            handleLeave(socket);
        });

        socket.on('disconnect', () => {
            handleLeave(socket);
            console.log(`User disconnected: ${socket.id}`);
        });
    });
};
