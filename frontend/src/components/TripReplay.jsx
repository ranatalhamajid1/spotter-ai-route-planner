import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Clock } from 'lucide-react';

const TripReplay = ({ events, onProgressChange }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(1.0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress(p => {
          const next = p + (speed * 0.001);
          if (next >= 1.0) {
            setIsPlaying(false);
            return 1.0;
          }
          return next;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  useEffect(() => {
    if (onProgressChange) onProgressChange(progress);
  }, [progress, onProgressChange]);

  const handleReset = () => {
    setProgress(0);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (progress >= 1.0) setProgress(0);
    setIsPlaying(!isPlaying);
  };

  if (!events || events.length === 0) return null;

  const firstEventTime = new Date(events[0].start_time).getTime();
  const lastEventTime = new Date(events[events.length - 1].end_time).getTime();
  const currentTimeMs = firstEventTime + (lastEventTime - firstEventTime) * progress;
  const timeFormatted = new Date(currentTimeMs).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const dateFormatted = new Date(currentTimeMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const progressPercent = Math.round(progress * 100);

  return (
    <div className="card-flat px-5 py-3.5 mt-3 flex items-center gap-3 flex-wrap sm:flex-nowrap">
      {/* Reset */}
      <button
        onClick={handleReset}
        className="p-2 rounded-lg hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)] hover:text-[var(--color-text)] transition-all duration-150"
        title="Reset"
      >
        <RotateCcw size={16} />
      </button>

      {/* Play/Pause */}
      <button
        onClick={togglePlay}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-md shadow-brand-500/20 hover:shadow-lg hover:shadow-brand-500/30 transition-all duration-200 active:scale-95"
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>

      {/* Speed selector */}
      <div className="flex bg-[var(--color-bg-subtle)] rounded-lg p-0.5 border border-[var(--color-border)]">
        {[1, 5, 20].map(s => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all duration-150 ${
              speed === s
                ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>

      {/* Progress slider */}
      <div className="flex-1 min-w-[120px] relative">
        <input
          type="range"
          min="0"
          max="100"
          value={progressPercent}
          onChange={(e) => setProgress(e.target.value / 100)}
          className="w-full"
        />
      </div>

      {/* Time display */}
      <div className="flex items-center gap-2 pl-2 border-l border-[var(--color-border)]">
        <Clock size={13} className="text-brand-500" />
        <div className="text-right">
          <div className="text-sm font-bold text-[var(--color-text)] font-mono tracking-tight leading-none">
            {timeFormatted}
          </div>
          <div className="text-[10px] text-[var(--color-muted)] font-medium mt-0.5">{dateFormatted}</div>
        </div>
      </div>
    </div>
  );
};

export default TripReplay;
