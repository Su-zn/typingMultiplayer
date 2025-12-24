import { generate } from 'random-words';

class RoomService {
    constructor() {
        this.rooms = {};
    }

    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    generateCompetitionText() {
        const words = generate(20);
        return words.join(' ');
    }

    getRoom(roomId) {
        return this.rooms[roomId];
    }

    createRoom(userName, socketId, customRoomId = null) {
        const roomId = (customRoomId && customRoomId.trim())
            ? customRoomId.trim().toUpperCase()
            : this.generateRoomId();

        if (this.rooms[roomId]) return null;

        this.rooms[roomId] = {
            id: roomId,
            creator: socketId,
            users: [
                {
                    socketId: socketId,
                    userName: userName || 'Anonymous',
                    wpm: 0,
                    accuracy: 100,
                    status: 'waiting',
                    wordsTyped: 0
                }
            ],
            status: 'waiting',
            competitionText: null
        };
        return this.rooms[roomId];
    }

    joinRoom(roomId, userName, socketId) {
        const room = this.rooms[roomId];
        if (!room) return { error: 'Room does not exist' };
        if (room.status === 'in-progress') return { error: 'Competition already started' };

        const userExists = room.users.some(u => u.socketId === socketId);
        if (userExists) return { error: 'You are already in this room' };

        const newUser = {
            socketId: socketId,
            userName: userName || 'Anonymous',
            wpm: 0,
            accuracy: 100,
            status: 'waiting',
            wordsTyped: 0
        };

        room.users.push(newUser);
        return { room, user: newUser };
    }

    leaveRoom(socketId) {
        const affectedRooms = [];

        for (const roomId in this.rooms) {
            const room = this.rooms[roomId];
            const userIndex = room.users.findIndex(u => u.socketId === socketId);

            if (userIndex !== -1) {
                const user = room.users[userIndex];
                room.users.splice(userIndex, 1);

                // If creator leaves, assign someone else or mark for deletion
                if (room.creator === socketId && room.users.length > 0) {
                    room.creator = room.users[0].socketId;
                }

                affectedRooms.push({ roomId, room, leftUser: user });

                // Delete room if empty
                if (room.users.length === 0) {
                    delete this.rooms[roomId];
                }
            }
        }
        return affectedRooms;
    }

    startCompetition(roomId, socketId) {
        const room = this.rooms[roomId];
        if (!room) return { error: 'Room does not exist' };
        if (room.creator !== socketId) return { error: 'Only creator can start' };
        // Allow restarting even if in-progress

        room.competitionText = this.generateCompetitionText();
        room.status = 'in-progress';
        room.users.forEach(u => u.status = 'typing');

        return { room, text: room.competitionText };
    }

    updateProgress(roomId, socketId, wpm, accuracy) {
        const room = this.rooms[roomId];
        if (!room) return null;

        const user = room.users.find(u => u.socketId === socketId);
        if (user) {
            user.wpm = wpm;
            user.accuracy = accuracy;
        }
        return room;
    }

    completeUser(roomId, socketId, finalWpm, accuracy) {
        const room = this.rooms[roomId];
        if (!room) return null;

        const user = room.users.find(u => u.socketId === socketId);
        if (user) {
            user.status = 'completed';
            user.wpm = finalWpm;
            user.accuracy = accuracy;
        }

        const allFinished = room.users.every(u => u.status === 'completed');
        if (allFinished) {
            room.status = 'finished';
        }

        return { room, allFinished };
    }
}

export const roomService = new RoomService();
