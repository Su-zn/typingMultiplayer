import React, { useState, useEffect } from 'react';

// Timer is fully self-contained. App just tells it when to run.
// Props:
// - running: boolean, start/stop the countdown
// - onTimeUp: callback when timer reaches 0
// - resetKey: change this value to reset timer back to 59s
function Timer({ running, onTimeUp, resetKey }) {
  // Store time in milliseconds so we can show fractions of a second
  const [timeLeftMs, setTimeLeftMs] = useState(59000);

  // Reset timer whenever resetKey changes
  useEffect(() => {
    setTimeLeftMs(59000);
  }, [resetKey]);

  // Countdown effect (updates every 10ms)
  useEffect(() => {
    if (!running) return;

    const id = setInterval(() => {
      setTimeLeftMs(prev => (prev <= 10 ? 0 : prev - 10));
    }, 10);

    return () => clearInterval(id);
  }, [running]);

  // Trigger onTimeUp only when time reaches zero
  useEffect(() => {
    if (timeLeftMs === 0 && running) {
      onTimeUp && onTimeUp();
    }
  }, [timeLeftMs, running, onTimeUp]);

  const seconds = Math.floor(timeLeftMs / 1000);
  const hundredths = Math.floor((timeLeftMs % 1000) / 10)
    .toString()
    .padStart(2, '0');

  const timeText = `${seconds.toString().padStart(2, '0')}:${hundredths}`;
  const colorClass = running ? 'text-yellow-400' : 'text-slate-400';

  return (
    <div
      className={`flex items-center justify-center text-2xl ${colorClass} w-full max-w-[800px] mb-6 font-mono tracking-widest`}
    >
      {/* Stopwatch icon to the left of the countdown */}
      <span className="mr-2">⏱️</span>
      <span>{timeText}</span>
    </div>
  );
}

export default Timer;