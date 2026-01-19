import { useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ProgressRing } from '../ui/ProgressRing';

interface GameTimerProps {
  duration: number; // Total time in seconds
  timeRemaining: number;
  isRunning: boolean;
  onTick: (time: number) => void;
  onComplete: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export function GameTimer({
  duration,
  timeRemaining,
  isRunning,
  onTick,
  onComplete,
  size = 'md',
}: GameTimerProps) {
  useEffect(() => {
    if (!isRunning || timeRemaining <= 0) return;

    const interval = setInterval(() => {
      const newTime = timeRemaining - 1;
      onTick(newTime);

      if (newTime <= 0) {
        onComplete();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, timeRemaining, onTick, onComplete]);

  const progress = (timeRemaining / duration) * 100;

  const getColor = useCallback(() => {
    if (progress > 50) return '#22c55e'; // Green
    if (progress > 25) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  }, [progress]);

  const sizes = {
    sm: { ring: 60, text: 'text-lg' },
    md: { ring: 80, text: 'text-2xl' },
    lg: { ring: 100, text: 'text-3xl' },
  };

  const { ring, text } = sizes[size];

  return (
    <motion.div
      animate={timeRemaining <= 5 && isRunning ? { scale: [1, 1.1, 1] } : {}}
      transition={{ duration: 0.5, repeat: timeRemaining <= 5 ? Infinity : 0 }}
    >
      <ProgressRing
        progress={progress}
        size={ring}
        strokeWidth={6}
        color={getColor()}
      >
        <span className={`${text} font-bold text-white tabular-nums`}>
          {timeRemaining}
        </span>
      </ProgressRing>
    </motion.div>
  );
}
