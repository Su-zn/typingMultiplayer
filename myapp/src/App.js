import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RandomWords from './components/RandomWords';
import Results from './components/Results';
import Timer from './components/Timer';
import Leaderboard from './components/LeaderBoard';
import { GoogleLogin } from '@react-oauth/google';
import { ToastContainer } from './components/Toast';
import { useSocket } from './hooks/useSocket';
import { useCompetition } from './hooks/useCompetition';

function App() {
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [usageCount, setUsageCount] = useState(0);
  const [userName, setUserName] = useState('');
  const [stats, setStats] = useState({
    accuracy: 100, errors: 0, wordsTyped: 0, correctWords: 0, totalChars: 0, correctChars: 0,
  });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalWpm, setFinalWpm] = useState(0);
  const [finalized, setFinalized] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [roomMode, setRoomMode] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [ownerId, setOwnerId] = useState(null);
  const [toasts, setToasts] = useState([]);

  const [timerResetKey, setTimerResetKey] = useState(0);
  const [restartKey, setRestartKey] = useState(0);
  const [maxLength, setMaxLength] = useState(null);
  const [timeUp, setTimeUp] = useState(false);
  const [typingDone, setTypingDone] = useState(false);

  const currentRoomRef = useRef(null);
  const roomModeRef = useRef(false);
  const toastIdRef = useRef(0);
  const stateRef = useRef({});

  // Essential sync for refs
  useEffect(() => {
    currentRoomRef.current = currentRoom;
    roomModeRef.current = roomMode;
  }, [currentRoom, roomMode]);

  const showToast = useCallback((message, type = 'info') => {
    const id = ++toastIdRef.current;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  const {
    competitionStarted, competitionFinished, setCompetitionFinished, competitionText,
    preCountdown, showCompetitionStarting, userInput, setUserInput,
    timerRunning, setTimerRunning, startTime, setStartTime,
    startCompetitionSequence, resetCompetition
  } = useCompetition(null, currentRoomRef, roomModeRef, showToast);

  // Sync stateRef with EVERYTHING
  useEffect(() => {
    stateRef.current = {
      userInput, timerRunning, maxLength, timeUp, typingDone, limitReached: (!isLoggedIn && usageCount >= 3),
      roomMode, competitionStarted, showCompetitionStarting, preCountdown,
      startTime, stats, finalized, currentRoom
    };
  }, [userInput, timerRunning, maxLength, timeUp, typingDone, isLoggedIn, usageCount, roomMode, competitionStarted, showCompetitionStarting, preCountdown, startTime, stats, finalized, currentRoom]);

  // Safety: Ensure we leave finished state when competition is starting
  useEffect(() => {
    if (showCompetitionStarting) {
      setCompetitionFinished(false);
      setTimeUp(false);
      setTypingDone(false);
      setFinalized(false);
    }
  }, [showCompetitionStarting, setCompetitionFinished]);

  const handleRoomJoined = useCallback((roomId, isCreator) => {
    if (typeof roomId === 'string') {
      setCurrentRoom(roomId);
      setRoomMode(true);
      setIsCreator(isCreator);
      showToast(isCreator ? `Room created: ${roomId}` : `Joined room: ${roomId}`, 'success');
      if (currentRoomRef.current !== roomId) resetCompetition();
    } else {
      // Prevent double-execution/notification if already left
      if (currentRoomRef.current === null) return;

      resetCompetition();
      setCurrentRoom(null);
      setRoomMode(false);
      setIsCreator(false);
      setLeaderboard([]);
      showToast('Left room', 'info');
    }
  }, [resetCompetition, showToast]);

  const socketHandlers = useMemo(() => ({
    'competition-started': (data) => {
      setTimeUp(false); setTypingDone(false); setFinalized(false);
      setElapsedSeconds(0); setFinalWpm(0);
      setStats({ accuracy: 100, errors: 0, wordsTyped: 0, correctWords: 0, totalChars: 0, correctChars: 0 });
      setCompetitionFinished(false);
      setRestartKey(k => k + 1);
      setTimerResetKey(k => k + 1);
      startCompetitionSequence(data);
    },
    'leaderboard-update': (data) => setLeaderboard(data),
    'competition-finished': (data) => {
      setLeaderboard(data.leaderboard);
      setCompetitionFinished(true);
    },
    'room-joined': (data) => {
      setLeaderboard(data.users);
      if (data.ownerId) setOwnerId(data.ownerId);
      handleRoomJoined(data.roomId, data.isCreator);
    },
    'room-created': (data) => {
      setLeaderboard(data.users);
      if (data.ownerId) setOwnerId(data.ownerId);
      handleRoomJoined(data.roomId, true);
    },
    'user-joined-room': (data) => {
      setLeaderboard(data.users);
      if (data.ownerId) setOwnerId(data.ownerId);
    },
    'user-left-room': (data) => {
      setLeaderboard(data.users);
      if (data.ownerId) setOwnerId(data.ownerId);
    },
    'room-left': () => handleRoomJoined(null, false)
  }), [startCompetitionSequence, setCompetitionFinished, handleRoomJoined]);

  const socket = useSocket(isLoggedIn, socketHandlers);

  useEffect(() => {
    const savedCount = Number(localStorage.getItem('usageCount') || 0);
    const savedIsLoggedIn = localStorage.getItem('IsLoggedIn') === 'true';
    const savedUserName = localStorage.getItem('UserName') || '';
    setUsageCount(savedCount);
    setIsLoggedIn(savedIsLoggedIn);
    setUserName(savedUserName);
    const id = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(id);
  }, []);

  const registerSession = useCallback(() => {
    if (isLoggedIn) return;
    setUsageCount(prev => {
      const next = prev + 1;
      localStorage.setItem('usageCount', String(next));
      return next;
    });
  }, [isLoggedIn]);

  const handleTimeUp = useCallback(() => {
    const s = stateRef.current;
    if (s.finalized) return;
    setElapsedSeconds(60);
    registerSession();
    const wpm = Math.max(0, Math.round((s.stats.correctChars / 5) / 1));
    setFinalWpm(wpm);
    setTimerRunning(false);
    setTimeUp(true);
    setFinalized(true);

    if (socket && s.currentRoom && s.competitionStarted) {
      socket.emit('typing-complete', { roomId: s.currentRoom, wpm, accuracy: s.stats.accuracy });
    }
  }, [registerSession, socket, setTimerRunning]);

  const handleCompleteTyping = useCallback(() => {
    const s = stateRef.current;
    if (s.finalized) return;
    const elapsed = Math.max(0, (performance.now() - s.startTime) / 1000);
    setElapsedSeconds(elapsed);
    registerSession();
    const durationMinutes = elapsed > 0 ? elapsed / 60 : 1 / 60;
    const wpm = Math.max(0, Math.round((s.stats.correctChars / 5) / durationMinutes));
    setFinalWpm(wpm);
    setTimerRunning(false);
    setTypingDone(true);
    setFinalized(true);

    if (socket && s.currentRoom && s.competitionStarted) {
      socket.emit('typing-complete', { roomId: s.currentRoom, wpm, accuracy: s.stats.accuracy });
    }
  }, [registerSession, socket, setTimerRunning]);

  const handleRestart = useCallback(() => {
    resetCompetition();
    setTimeUp(false); setTypingDone(false); setFinalized(false);
    setElapsedSeconds(0); setFinalWpm(0);
    setLeaderboard([]);
    setRestartKey(k => k + 1);
    setTimerResetKey(k => k + 1);
    setStats({ accuracy: 100, errors: 0, wordsTyped: 0, correctWords: 0, totalChars: 0, correctChars: 0 });
  }, [resetCompetition]);

  const handleRestartCompetition = useCallback(() => {
    if (socket && currentRoomRef.current) socket.emit('start-competition', { roomId: currentRoomRef.current });
  }, [socket]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const s = stateRef.current;
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.isContentEditable)) return;
      if (s.timeUp || s.typingDone || s.limitReached) return;
      if (s.roomMode && s.competitionStarted && (s.showCompetitionStarting || s.preCountdown !== null)) return;
      if (e.key === 'Backspace') { setUserInput(prev => prev.slice(0, -1)); return; }
      if (e.key.length > 1) return;
      setUserInput(prev => {
        if (s.maxLength != null && prev.length >= s.maxLength) return prev;
        if (!s.timerRunning && prev.length === 0 && (!s.roomMode || !s.competitionStarted)) {
          setStartTime(performance.now());
          setTimerRunning(true);
          setTimerResetKey(k => k + 1);
        }
        return prev + e.key;
      });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setUserInput, setStartTime, setTimerRunning]);

  useEffect(() => {
    const s = stateRef.current;
    if (!socket || !s.currentRoom || !s.competitionStarted || !s.timerRunning || s.typingDone || s.timeUp) return;
    const interval = setInterval(() => {
      const cur = stateRef.current;
      const elapsed = Math.max(0, (performance.now() - cur.startTime) / 1000);
      const wpm = Math.max(0, Math.round((cur.stats.correctChars / 5) / (elapsed / 60 || 0.001)));
      socket.emit('typing-progress', { roomId: cur.currentRoom, wpm, accuracy: cur.stats.accuracy, status: 'typing' });
    }, 500);
    return () => clearInterval(interval);
  }, [socket, competitionStarted, timerRunning, typingDone, timeUp]);

  const handleGoogleSuccess = useCallback((credentialResponse) => {
    setIsLoggedIn(true);
    localStorage.setItem('IsLoggedIn', 'true');
    const credential = credentialResponse?.credential;
    if (credential) {
      try {
        const payload = JSON.parse(atob(credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        const name = payload.name || payload.given_name || '';
        if (name) { setUserName(name); localStorage.setItem('UserName', name); }
      } catch (e) { }
    }
  }, []);

  const handleLogout = useCallback(() => {
    setIsLoggedIn(false); setUserName('');
    localStorage.removeItem('IsLoggedIn'); localStorage.removeItem('UserName');
  }, []);

  if (loading) {
    return (
      <div className="App flex flex-col items-center justify-center w-full min-h-screen bg-slate-950">
        <div className="w-12 h-12 border-4 border-slate-700 border-t-green-500 rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-500 font-medium">Loading TypingMaster...</p>
      </div>
    );
  }

  return (
    <div className="App flex flex-col items-center w-full min-h-screen bg-slate-950 text-slate-100">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <Navbar
        userName={userName} isLoggedIn={isLoggedIn} onRoomJoined={handleRoomJoined}
        onCompetitionStart={startCompetitionSequence} onGoogleSuccess={handleGoogleSuccess}
        onGoogleError={() => alert('Login Error')} onLogout={handleLogout}
        competitionStarted={competitionStarted} showToast={showToast}
      />
      <main className="flex flex-col items-center justify-center w-full grow pt-20 px-4 md:px-6 pb-12 md:pb-20 max-w-7xl min-h-[calc(100vh-80px)]">
        {roomMode && competitionStarted && (
          <div className="w-full flex justify-center mb-12">
            {leaderboard.length > 0 ? (
              <Leaderboard
                leaderboard={leaderboard} userName={userName || 'Anonymous'}
                isFinal={competitionFinished} isCreator={isCreator}
                isTyping={competitionStarted && !typingDone && !timeUp}
                onRestart={handleRestartCompetition}
              />
            ) : <div className="text-slate-500 text-sm italic">Waiting for players...</div>}
          </div>
        )}
        <div className="flex flex-col items-center w-full max-w-4xl">
          {showCompetitionStarting && (
            <div className="fixed inset-0 flex items-center justify-center z-[100] bg-black/60">
              <div className="bg-slate-900 border border-slate-700 p-8 rounded shadow-xl text-center">
                <h2 className="text-2xl font-bold text-white mb-2">Competition Starting!</h2>
                <p className="text-slate-400">Get ready...</p>
              </div>
            </div>
          )}
          {preCountdown !== null && (
            <div className="fixed inset-0 flex items-center justify-center z-[110] bg-black/20 pointer-events-none">
              <div className="text-9xl font-bold text-yellow-400">{preCountdown}</div>
            </div>
          )}
          <div className="w-full flex flex-col items-center">
            {!competitionFinished && !(timeUp || typingDone) ? (
              <div className="w-full flex flex-col items-center">
                {(!roomMode || competitionStarted) && <Timer running={timerRunning} onTimeUp={handleTimeUp} resetKey={timerResetKey} />}
                {roomMode && !competitionText && !competitionStarted ? (
                  <div className="mt-8 p-4 md:p-6 border border-slate-700 rounded-xl bg-slate-900/50 backdrop-blur-sm text-center w-full max-w-2xl shadow-2xl">
                    <div className="flex items-center justify-between mb-6 border-b border-slate-700 pb-4">
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="text-2xl">🎮</span> Lobby <span className="text-slate-500 text-sm font-normal">({currentRoom})</span>
                      </h3>
                      <div className="px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold rounded-full uppercase tracking-wider animate-pulse">
                        Waiting for players
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                      {leaderboard.map((u, i) => (
                        <div key={i} className={`flex items-center p-3 rounded-lg border transition-all duration-300 ${u.userName === userName ? 'bg-slate-800/80 border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.1)]' : 'bg-slate-800/40 border-slate-700'}`}>
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg mr-3 ${u.userName === userName ? 'bg-gradient-to-br from-green-500 to-emerald-700 text-white' : 'bg-slate-700 text-slate-300'}`}>
                            {u.userName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col items-start">
                            <span className={`font-medium ${u.userName === userName ? 'text-white' : 'text-slate-300'}`}>
                              {u.userName} {u.userName === userName && <span className="text-slate-400 font-normal ml-1">(You)</span>}
                              {u.socketId === ownerId && <span className="text-yellow-500 font-bold ml-1 text-xs px-2 py-0.5 border border-yellow-500/30 bg-yellow-500/10 rounded-full">Admin</span>}
                            </span>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                              Ready
                            </span>
                          </div>
                          {u.userName === userName && <div className="ml-auto text-green-500">✨</div>}
                        </div>
                      ))}
                      {/* Empty slots placeholders (optional visual filler) */}
                      {Array.from({ length: Math.max(0, 4 - leaderboard.length) }).map((_, i) => (
                        <div key={`empty-${i}`} className="flex items-center p-3 rounded-lg border border-slate-800/50 bg-slate-900/20 border-dashed opacity-50">
                          <div className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center mr-3 text-slate-600">?</div>
                          <span className="text-slate-600 text-sm italic">Slot Open</span>
                        </div>
                      ))}
                    </div>

                    {isCreator && (
                      <button
                        onClick={handleRestartCompetition}
                        className="group relative w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-lg font-bold shadow-lg transform transition-all hover:scale-105 active:scale-95"
                      >
                        <span className="flex items-center justify-center gap-2">
                          🚀 Start Race
                        </span>
                        <div className="absolute inset-0 rounded-lg bg-white/20 blur opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      </button>
                    )}
                    {!isCreator && (
                      <p className="text-slate-500 text-sm italic animate-pulse">Waiting for host to start...</p>
                    )}
                  </div>
                ) : (
                  <RandomWords
                    userInput={userInput} onComplete={handleCompleteTyping}
                    restartKey={restartKey} onStatsChange={setStats}
                    onMaxLengthChange={setMaxLength} competitionText={roomMode ? competitionText : null}
                  />
                )}
              </div>
            ) : (
              <div className="py-12 text-center">
                {roomMode && (
                  <div className="p-6 bg-slate-900 border border-slate-800 rounded">
                    <h3 className="text-xl font-bold text-green-500">Race Finished!</h3>
                    <p className="text-slate-400 mt-2">Check the leaderboard for standings.</p>
                  </div>
                )}
              </div>
            )}
          </div>
          {(timeUp || typingDone) && !roomMode && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
              <Results onRestart={handleRestart} timeUp={timeUp} stats={stats} wpm={finalWpm} elapsedSeconds={elapsedSeconds} />
            </div>
          )}
          {!isLoggedIn && usageCount >= 3 && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-500 animate-in fade-in p-4">
              <div className="relative bg-slate-900 border border-slate-700 p-8 md:p-10 rounded-2xl shadow-2xl max-w-sm w-full text-center overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent pointer-events-none"></div>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-rose-600"></div>

                <div className="mb-6 mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center text-3xl">
                  🔒
                </div>

                <h2 className="text-3xl font-bold bg-gradient-to-r from-red-400 to-rose-600 bg-clip-text text-transparent mb-3">
                  Limit Reached
                </h2>

                <p className="text-slate-400 mb-8 leading-relaxed text-sm">
                  You've reached your daily practice limit for guest users.
                  <br />
                  <span className="text-slate-300 font-medium">Log in now to unlock unlimited practice!</span>
                </p>

                <div className="flex justify-center transform transition-transform hover:scale-105 duration-300">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => alert('Login Error')}
                    theme="filled_black"
                    shape="pill"
                  />
                </div>

                <div className="mt-6 text-xs text-slate-600">
                  Join thousands of typists improving every day.
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default App;
