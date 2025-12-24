import React, { useState, useEffect, useRef } from 'react';
import { getSocket } from '../utils/socket';
import { GoogleLogin } from '@react-oauth/google';

function Navbar({
  userName,
  isLoggedIn,
  onRoomJoined,
  onCompetitionStart,
  onGoogleSuccess,
  onGoogleError,
  onLogout,
  competitionStarted = false,
  showToast,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [roomId, setRoomId] = useState('');
  const [createRoomId, setCreateRoomId] = useState('');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [isCreator, setIsCreator] = useState(false);
  const [roomUsers, setRoomUsers] = useState([]);
  const [error, setError] = useState(null);
  const dropdownRef = useRef(null);
  const socketRef = useRef(null);
  const currentRoomRef = useRef(null); // Track room state for socket listeners

  // Sync ref with state
  useEffect(() => {
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  // Initialize socket and listen for room events
  useEffect(() => {
    if (!isLoggedIn) return;

    const socket = getSocket();
    socketRef.current = socket;

    const handleRoomCreated = (data) => {
      setCurrentRoom(data.roomId);
      setIsCreator(true);
      setRoomUsers(data.users);
      setRoomId(data.roomId);
      setDropdownOpen(false);
      setShowCreateForm(false);
      // onRoomJoined removed: duplicate of App.js socket handler
      // onRoomJoined && onRoomJoined(data.roomId, true);
    };

    const handleRoomJoined = (data) => {
      setCurrentRoom(data.roomId);
      setIsCreator(data.isCreator);
      setRoomUsers(data.users);
      setRoomId(data.roomId);
      setDropdownOpen(false);
      setShowJoinForm(false);
      // onRoomJoined removed: duplicate of App.js socket handler
      // onRoomJoined && onRoomJoined(data.roomId, data.isCreator);
    };

    const handleUserJoined = (data) => {
      setRoomUsers(data.users);
      if (showToast && data.userName) {
        showToast(`${data.userName} joined the room`, 'info');
      }
    };

    const handleUserLeft = (data) => {
      // Filter out events from other rooms (if any legacy multi-room state exists)
      if (currentRoomRef.current && data.roomId && data.roomId !== currentRoomRef.current) return;

      setRoomUsers(data.users);
      if (showToast && data.userName) {
        showToast(`${data.userName} left the room`, 'info');
      }
      // If current user left or room is empty, reset room state
      if (data.users.length === 0 || !data.users.find(u => u.socketId === socket.id)) {
        setCurrentRoom(null);
        currentRoomRef.current = null; // Sync immediately
        setRoomId('');
        setIsCreator(false);
        setRoomUsers([]);
        if (onRoomJoined) {
          onRoomJoined(null, false);
        }
      }
    };

    const handleRoomLeft = (data) => {
      // State is already reset in handleLeaveRoom, but ensure it's cleared
      setCurrentRoom(null);
      currentRoomRef.current = null; // Sync immediately
      setRoomId('');
      setIsCreator(false);
      setRoomUsers([]);
      // Redundant: App.js handles room-left event directly
    };

    const handleCompetitionStarted = (data) => {
      // Defensive check: Must be in a room
      if (currentRoomRef.current) {
        // Strict check ONLY if server sends ID
        if (data.roomId && data.roomId !== currentRoomRef.current) return;

        onCompetitionStart && onCompetitionStart(data);
      }
    };

    const handleRoomError = (data) => {
      setError(data.message);
      setTimeout(() => setError(''), 3000);
    };

    socket.on('room-created', handleRoomCreated);
    socket.on('room-joined', handleRoomJoined);
    socket.on('user-joined-room', handleUserJoined);
    socket.on('user-left-room', handleUserLeft);
    socket.on('room-left', handleRoomLeft);
    socket.on('competition-started', handleCompetitionStarted);
    socket.on('room-error', handleRoomError);

    return () => {
      if (socket) {
        socket.off('room-created', handleRoomCreated);
        socket.off('room-joined', handleRoomJoined);
        socket.off('user-joined-room', handleUserJoined);
        socket.off('user-left-room', handleUserLeft);
        socket.off('room-left', handleRoomLeft);
        socket.off('competition-started', handleCompetitionStarted);
        socket.off('room-error', handleRoomError);
      }
    };
  }, [isLoggedIn, onRoomJoined, onCompetitionStart, showToast]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setShowCreateForm(false);
        setShowJoinForm(false);
        setRoomId('');
        setCreateRoomId('');
      }
    };

    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen]);

  const handleCreateRoomClick = () => {
    setShowCreateForm(true);
    setShowJoinForm(false);
  };

  const handleJoinRoomClick = () => {
    setShowJoinForm(true);
    setShowCreateForm(false);
  };

  const handleCreateRoom = () => {
    const socket = getSocket();
    if (!socket || !userName) return;
    const roomIdToCreate = createRoomId.trim().toUpperCase() || null;
    socket.emit('create-room', { userName, roomId: roomIdToCreate });
  };

  const handleJoinRoom = () => {
    const socket = getSocket();
    if (!socket) {
      setError('Socket not connected. Please refresh the page.');
      return;
    }
    if (!userName) {
      setError('Please log in to join a room.');
      return;
    }
    if (!roomId.trim()) {
      setError('Please enter a room ID.');
      return;
    }
    socket.emit('join-room', { userName, roomId: roomId.trim().toUpperCase() });
  };

  const handleStartCompetition = () => {
    const socket = getSocket();
    if (!socket || !roomId || !isCreator) return;
    socket.emit('start-competition', { roomId });
  };

  const handleLeaveRoom = () => {
    const socket = getSocket();
    if (!socket || !currentRoom) return;

    socket.emit('leave-room', { roomId: currentRoom });

    // Reset local state immediately
    setCurrentRoom(null);
    currentRoomRef.current = null; // Sync immediately
    setRoomId('');
    setRoomId('');
    setIsCreator(false);
    setRoomUsers([]);
    setDropdownOpen(false);

    // Redundant: App.js handles room-left event directly
    // Restore manual notification to fix 'stuck' state if server event is missed
    if (onRoomJoined) {
      onRoomJoined(null, false);
    }
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 h-16 md:h-20 flex items-center justify-between z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 shadow-xl px-4 md:px-8"
    >
      {/* Left side: App title */}
      <h1
        className="text-xl md:text-3xl font-bold shrink-0 tracking-tight"
        style={{ color: '#22c55e' }}
      >
        Multiplayer Typing
      </h1>

      {/* Right side: User pill with dropdown */}
      <div className="flex items-center gap-3 relative" ref={dropdownRef}>
        <div
          className="flex items-center bg-slate-800 px-3 py-1 rounded-full border border-slate-600 shrink-0 cursor-pointer"
          onClick={() => setDropdownOpen(!dropdownOpen)}
        >
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-900 font-bold text-sm uppercase">
            {(userName && userName.charAt(0)) || 'G'}
          </div>
          <span className="text-xs md:text-sm text-white max-w-[100px] md:max-w-[160px] truncate whitespace-nowrap" style={{ marginLeft: '0.5rem', paddingLeft: '0.5rem', paddingRight: '0.75rem' }}>
            {isLoggedIn ? (userName || 'Logged in') : 'Guest'}
          </span>
        </div>

        {/* Dropdown button - optional extra toggle for logged-in users */}
        {isLoggedIn && (
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="text-white hover:text-green-400 transition-colors p-1 flex items-center justify-center"
            style={{ width: '1.5rem', height: '1.5rem' }}
          >
            {dropdownOpen ? (
              // Cross icon when dropdown is open
              <div className="relative w-4 h-4">
                <span className="absolute top-1/2 left-0 w-full h-0.5 bg-current transform -translate-y-1/2 rotate-45"></span>
                <span className="absolute top-1/2 left-0 w-full h-0.5 bg-current transform -translate-y-1/2 -rotate-45"></span>
              </div>
            ) : (
              // Three bars icon when dropdown is closed
              <div className="flex flex-col gap-1">
                <span className="block w-4 h-0.5 bg-current"></span>
                <span className="block w-4 h-0.5 bg-current"></span>
                <span className="block w-4 h-0.5 bg-current"></span>
              </div>
            )}
          </button>
        )}

        {/* Dropdown menu */}
        {dropdownOpen && (
          <div
            className="absolute top-full right-0 bg-slate-800 border border-slate-600 rounded-lg shadow-lg min-w-[250px] overflow-hidden z-50"
            style={{
              boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
              marginTop: '0.5rem',
            }}
          >
            {/* Guest: show Google login */}
            {!isLoggedIn && (
              <div style={{ padding: '0.75rem' }}>
                <div className="text-xs text-slate-200 mb-2 text-center">
                  Sign in to create or join rooms
                </div>
                <div className="flex justify-center">
                  <GoogleLogin
                    onSuccess={onGoogleSuccess}
                    onError={onGoogleError}
                    size="small"
                    shape="pill"
                  />
                </div>
              </div>
            )}

            {/* Logged-in: room controls + logout */}
            {isLoggedIn && (
              <>
                {!currentRoom && !showCreateForm && !showJoinForm && (
                  <div style={{ padding: '0.5rem' }}>
                    <button
                      onClick={handleCreateRoomClick}
                      className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-slate-700 transition-colors rounded"
                    >
                      Create Room
                    </button>
                    <button
                      onClick={handleJoinRoomClick}
                      className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-slate-700 transition-colors rounded mt-1"
                    >
                      Join Room
                    </button>
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onLogout && onLogout();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-300 hover:bg-slate-700 transition-colors rounded mt-2"
                    >
                      Logout
                    </button>
                  </div>
                )}

                {currentRoom && (
                  <div style={{ padding: '1rem' }}>
                    <div className="text-xs text-green-300 mb-2 font-bold">Room: {roomId}</div>
                    <div className="text-xs text-slate-400 mb-2">Players ({roomUsers.length}):</div>
                    <div className="text-xs text-slate-300 mb-3 max-h-24 overflow-y-auto">
                      {roomUsers.map((user, idx) => (
                        <div key={idx}>
                          {user.userName}{' '}
                          {socketRef.current?.id === user.socketId && '(You)'}
                          {isCreator && socketRef.current?.id === user.socketId && ' (Creator)'}
                        </div>
                      ))}
                    </div>
                    {isCreator && !competitionStarted && (
                      <button
                        onClick={handleStartCompetition}
                        className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium transition-colors mb-2"
                      >
                        Start Competition
                      </button>
                    )}
                    <button
                      onClick={handleLeaveRoom}
                      className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded text-sm font-medium transition-colors mb-2"
                    >
                      Leave Room
                    </button>
                    {error && (
                      <div className="text-xs text-red-400 mt-2">{error}</div>
                    )}
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onLogout && onLogout();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-300 hover:bg-slate-700 transition-colors rounded mt-2"
                    >
                      Logout
                    </button>
                  </div>
                )}

                {/* Create Room Form */}
                {showCreateForm && !currentRoom && (
                  <div style={{ padding: '1rem' }}>
                    <input
                      type="text"
                      value={createRoomId}
                      onChange={(e) => setCreateRoomId(e.target.value.toUpperCase())}
                      placeholder="Room ID (optional - leave empty for auto)"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm placeholder-slate-400 focus:outline-none focus:border-green-500 mb-2"
                    />
                    <button
                      onClick={handleCreateRoom}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium transition-colors mb-2"
                    >
                      Create Room
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateForm(false);
                        setCreateRoomId('');
                      }}
                      className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-sm transition-colors"
                    >
                      Cancel
                    </button>
                    {error && (
                      <div className="text-xs text-red-400 mt-2">{error}</div>
                    )}
                  </div>
                )}

                {/* Join Room Form */}
                {showJoinForm && !currentRoom && (
                  <div style={{ padding: '1rem' }}>
                    <input
                      type="text"
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                      placeholder="Enter Room ID"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm placeholder-slate-400 focus:outline-none focus:border-green-500 mb-2"
                    />
                    <button
                      onClick={handleJoinRoom}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium transition-colors mb-2"
                    >
                      Join
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowJoinForm(false);
                        setRoomId('');
                      }}
                      className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-sm transition-colors"
                    >
                      Cancel
                    </button>
                    {error && (
                      <div className="text-xs text-red-400 mt-2">{error}</div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

