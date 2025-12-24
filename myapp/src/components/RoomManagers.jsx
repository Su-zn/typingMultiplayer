import React from 'react'
import { useState, useEffect } from 'react';
import { getSocket } from '../utils/socket';

function RoomManagers({ userName, onRoomjoined, onCompetetionStart }) {

  const [socket, setSocket] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [roomId, setRoomId] = useState('');
  const [isCreator, setIsCreator] = useState(true);
  const [roomUsers, setRoomUsers] = useState([]);
  const [joinRoomId, setJoinRoomId] = useState('');
  const [error, setError] = useState(null);



  useEffect(() => {
    const socket = getSocket();
    setSocket(socket);


    socket.on('room-created', (data) => {
      setCurrentRoom(data.roomId);
      setIsCreator(true);
      setRoomUsers(data.users);
      setRoomId(data.roomId);
      onRoomjoined && onRoomjoined(data.roomId, true);
    })


    socket.on('room-joined', (data) => {
      setCurrentRoom(data.roomId);
      setIsCreator(data.isCreator);
      setRoomUsers(data.users);
      setJoinRoomId(data.roomId);
      onRoomjoined && onRoomjoined(data.roomId, data.isCreator);
    })

    socket.on('user-joined-room', (data) => {
      setRoomUsers(data.users)
    })




    socket.on('room-error', (data) => {
      setError(data.message);
      setTimeout(() => setError(''), 3000);
    });

    return () => {
      socket.off('room-created');
      socket.off('room-joined');
      socket.off('user-joined-room');
      socket.off('room-error');
    }
  }, [onRoomjoined, onCompetetionStart]);

  const handleCreateRoom = () => {
    const sock = getSocket();
    if (!sock || !userName) return;
    sock.emit('create-room', { userName });
  }


  const handleJoinRoom = () => {
    const sock = getSocket();
    if (!sock || !userName || !joinRoomId) return;
    sock.emit('join-room', { userName, roomId: joinRoomId })
  }

  const handleStartCompetition = () => {
    const sock = getSocket();
    if (!sock || !roomId || !isCreator) return;
    sock.emit('start-competition', { roomId });
  }

  if (currentRoom) {
    return (
      <div className="room-container" style={{
        backgroundColor: '#0f172a',
        borderRadius: '14px',
        padding: '1.5rem',
        border: '2px solid #22c55e',
        marginBottom: '2rem',
        maxWidth: '600px',
        width: '100%'
      }}>
        <h2 className="text-xl font-bold text-green-300 mb-4">
          Room: {roomId}
        </h2>

        {error && (
          <div className="text-red-400 mb-2">{error}</div>
        )}

        <div className="mb-4">
          <h3 className="text-lg text-slate-200 mb-2">Players ({roomUsers.length}):</h3>
          <div className="flex flex-col gap-2">
            {roomUsers.map((user, idx) => (
              <div key={idx} className="text-slate-300">
                {user.userName} {user.socketId === socket?.id && '(You)'}
                {isCreator && user.socketId === socket?.id && ' (Creator)'}
              </div>
            ))}
          </div>
        </div>

        {isCreator && (
          <button
            onClick={handleStartCompetition}
            className="px-6 py-2 rounded-md bg-green-600 text-white hover:bg-green-700"
          >
            Start Competition
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="room-manager" style={{
      backgroundColor: '#0f172a',
      borderRadius: '14px',
      padding: '1.5rem',
      border: '2px solid #22c55e',
      marginBottom: '2rem',
      maxWidth: '600px',
      width: '100%'
    }}>
      <h2 className="text-xl font-bold text-green-300 mb-4">
        Multiplayer Room
      </h2>

      {error && (
        <div className="text-red-400 mb-2">{error}</div>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <button
            onClick={handleCreateRoom}
            className="w-full px-6 py-2 rounded-md bg-green-600 text-white hover:bg-green-700"
          >
            Create Room
          </button>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
            placeholder="Enter Room ID"
            className="flex-1 px-4 py-2 rounded-md bg-slate-800 text-white border border-slate-600"
            style={{ color: 'white' }}
          />
          <button
            onClick={handleJoinRoom}
            className="px-6 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
          >
            Join
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoomManagers