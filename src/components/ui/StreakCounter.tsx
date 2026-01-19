import { motion } from 'framer-motion';
import { useStreak } from '../../hooks/useStreak';

interface StreakCounterProps {
  showMessage?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function StreakCounter({ showMessage = true, size = 'md' }: StreakCounterProps) {
  const { currentStreak, streakStatus, streakMessage, nextMilestone, streakFreezes } = useStreak();

  const statusColors = {
    new: 'text-slate-400 border-slate-500/30 bg-slate-500/10',
    active: 'text-orange-400 border-orange-500/30 bg-orange-500/10',
    pending: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10 animate-pulse',
    broken: 'text-red-400 border-red-500/30 bg-red-500/10',
  };

  const sizeClasses = {
    sm: 'text-sm px-2 py-1',
    md: 'text-base px-3 py-1.5',
    lg: 'text-lg px-4 py-2',
  };

  const iconSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  const progress = currentStreak > 0 ? (currentStreak / nextMilestone) * 100 : 0;

  return (
    <div className="flex flex-col items-center gap-2">
      <motion.div
        className={`
          flex items-center gap-2
          border rounded-full
          ${statusColors[streakStatus]}
          ${sizeClasses[size]}
        `}
        animate={streakStatus === 'pending' ? { scale: [1, 1.05, 1] } : {}}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <span className={iconSizes[size]}>&#128293;</span>
        <span className="font-bold">{currentStreak}</span>
        <span className="text-xs uppercase tracking-wide opacity-60">day{currentStreak !== 1 ? 's' : ''}</span>
      </motion.div>

      {showMessage && (
        <p className="text-sm text-slate-400">{streakMessage}</p>
      )}

      {currentStreak > 0 && (
        <div className="w-full max-w-[200px]">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Progress</span>
            <span>{nextMilestone} day milestone</span>
          </div>
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, progress)}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {streakFreezes > 0 && (
        <div className="flex items-center gap-1 text-xs text-cyan-400">
          <span>&#10052;</span>
          <span>{streakFreezes} freeze{streakFreezes !== 1 ? 's' : ''} available</span>
        </div>
      )}
    </div>
  );
}
