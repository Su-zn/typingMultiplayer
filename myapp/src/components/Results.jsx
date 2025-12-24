import React from 'react';

function Results({ onRestart, timeUp, stats, wpm, elapsedSeconds }) {
  const accuracy = stats?.accuracy ?? 0;

  const timeSeconds =
    elapsedSeconds && elapsedSeconds > 0
      ? elapsedSeconds.toFixed(1)
      : '60.0';

  return (
    <div className="relative flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 p-6 md:p-10 rounded-2xl shadow-2xl w-full max-w-sm md:max-w-2xl overflow-hidden animate-in zoom-in-50 duration-300 mx-4">
      <div className="absolute inset-0 bg-gradient-to-b from-green-500/5 to-transparent pointer-events-none"></div>

      {timeUp && (
        <div className="absolute top-0 left-0 right-0 bg-red-500/10 py-1 text-center text-xs font-bold text-red-400 uppercase tracking-widest border-b border-red-500/20">
          Time Limit Reached
        </div>
      )}

      <h2 className="text-2xl font-bold text-white mb-8 mt-2 flex items-center gap-2">
        <span className="text-3xl">🎉</span> Session Complete
      </h2>

      <div className="flex flex-col sm:flex-row justify-center gap-8 sm:gap-12 text-center mb-10 w-full">
        <div className="flex flex-col items-center group">
          <div className="relative">
            <div className="absolute -inset-4 bg-green-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="relative text-6xl font-black bg-gradient-to-br from-green-400 to-emerald-600 bg-clip-text text-transparent mb-2 drop-shadow-sm">
              {wpm}
            </div>
          </div>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest border-t border-slate-700 pt-2 w-full">
            WPM
          </div>
        </div>

        <div className="hidden sm:block w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent"></div>
        <div className="block sm:hidden w-1/2 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent self-center"></div>

        <div className="flex flex-col items-center">
          <div className="text-4xl font-bold text-slate-300 mb-3 mt-2">
            {accuracy}%
          </div>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest border-t border-slate-700 pt-2 w-full">
            Accuracy
          </div>
        </div>

        <div className="hidden sm:block w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent"></div>
        <div className="block sm:hidden w-1/2 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent self-center"></div>

        <div className="flex flex-col items-center">
          <div className="text-4xl font-bold text-slate-300 mb-3 mt-2">
            {timeSeconds}<span className="text-lg text-slate-500 font-normal">s</span>
          </div>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest border-t border-slate-700 pt-2 w-full">
            Time
          </div>
        </div>
      </div>

      <button
        onClick={onRestart}
        className="group relative w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-green-900/20 transform transition-all duration-200 hover:-translate-y-1 hover:shadow-green-500/30 overflow-hidden"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full rotate-12 group-hover:translate-y-[-150%] transition-transform duration-700 ease-out"></div>
        <span className="relative flex items-center justify-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transition-transform group-hover:rotate-180 duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Start New Session
        </span>
      </button>

      <div className="mt-6 flex gap-4 text-xs text-slate-600 font-medium">
        <span className="flex items-center gap-1">⌨️ Enter to restart</span>
        <span className="flex items-center gap-1">🖱️ Click to dismiss</span>
      </div>
    </div>
  );
}

export default Results;