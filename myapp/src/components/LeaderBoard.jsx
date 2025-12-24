import React, { useState, useEffect, useRef } from 'react';

// Animated counter component for WPM
function AnimatedNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(value);
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    if (displayValue === value) return;

    const startValue = displayValue;
    const endValue = value;
    const duration = 300;

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.round(startValue + (endValue - startValue) * easeOut);

      setDisplayValue(currentValue);
      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        startTimeRef.current = null;
      }
    };
    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [value, displayValue]);

  return <span>{displayValue}</span>;
}

function Leaderboard({ leaderboard, userName, isFinal = false, isCreator = false, onRestart = null }) {
  const prevPositionsRef = useRef({});

  if (!leaderboard || !Array.isArray(leaderboard) || leaderboard.length === 0) {
    return null;
  }

  // Process data with position tracking
  const sortedData = [...leaderboard]
    .sort((a, b) => b.wpm - a.wpm)
    .map((entry, index) => {
      const currentPos = index + 1;
      const prevPos = prevPositionsRef.current[entry.userName];
      const movedUp = prevPos !== undefined && currentPos < prevPos;
      const movedDown = prevPos !== undefined && currentPos > prevPos;

      prevPositionsRef.current[entry.userName] = currentPos;

      return { ...entry, position: currentPos, movedUp, movedDown };
    });

  return (
    <div className="bg-slate-900 border border-slate-700 p-8 rounded shadow-xl max-w-md w-full my-8">
      <h2 className="text-xl font-bold text-center mb-4 text-green-400">
        {isFinal ? '🏆 Final Rankings' : '📊 Live Leaderboard'}
      </h2>

      <div className="space-y-2">
        {sortedData.map((entry) => (
          <div
            key={entry.userName}
            className={`flex justify-between items-center p-3 rounded transition-all duration-500 ${entry.userName === userName ? 'bg-slate-800 border border-green-500 shadow-lg' : 'bg-slate-800/40 border border-slate-700/50'
              }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex items-center justify-center rounded-full font-bold w-8 h-8 text-xs ${entry.position === 1 ? 'bg-yellow-500 text-yellow-900' :
                  entry.position === 2 ? 'bg-slate-300 text-slate-900' :
                    entry.position === 3 ? 'bg-amber-700 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
              >
                {entry.position === 1 ? '🥇' : entry.position === 2 ? '🥈' : entry.position === 3 ? '🥉' : `#${entry.position}`}
              </div>
              <div className="flex flex-col">
                <span className={`text-sm ${entry.userName === userName ? 'font-bold text-green-300' : 'text-slate-200'}`}>
                  {entry.userName} {entry.userName === userName && '(You)'}
                  {entry.movedUp && <span className="text-green-400 ml-1 inline-block animate-bounce">↑</span>}
                  {entry.movedDown && <span className="text-red-400 ml-1 inline-block animate-bounce">↓</span>}
                </span>

                {/* WPM Bar */}
                <div className="w-20 sm:w-32 bg-slate-700/50 rounded-full h-1.5 mt-1">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${entry.wpm > 80 ? 'bg-purple-500' : entry.wpm > 50 ? 'bg-green-500' : 'bg-orange-500'
                      }`}
                    style={{ width: `${Math.min(100, (entry.wpm / 140) * 100)}%` }}
                  />
                </div>

                <span className={`text-[10px] uppercase font-bold mt-1 px-1.5 py-0.5 rounded w-fit ${entry.status === 'completed' ? 'bg-green-600/20 text-green-400' : 'bg-orange-600/20 text-orange-400'
                  }`}>
                  {entry.status || 'typing'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-lg text-green-300">
                <AnimatedNumber value={entry.wpm} /> <span className="text-xs">WPM</span>
              </div>
              <div className="text-xs text-slate-500 font-medium">{entry.accuracy}% ACC</div>
            </div>
          </div>
        ))}
      </div>

      {isFinal && isCreator && onRestart && (
        <div className="mt-16 pt-8 border-t border-slate-700/50">
          <button
            onClick={onRestart}
            className="group relative w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-green-900/20 transform transition-all duration-200 hover:-translate-y-0.5 hover:shadow-green-500/30 overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full rotate-12 group-hover:translate-y-[-150%] transition-transform duration-700 ease-out"></div>
            <span className="relative flex items-center justify-center gap-2 text-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transition-transform group-hover:rotate-180 duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Start New Round
            </span>
          </button>
          <p className="text-center text-slate-500 text-xs mt-3 opacity-60">
            Only the host can start a new round
          </p>
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
