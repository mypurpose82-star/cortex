import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { useSound } from '../../hooks/useSound';

interface FeedbackOverlayProps {
  type: 'success' | 'error' | 'levelUp' | null;
  message?: string;
  score?: number;
  onComplete?: () => void;
}

export function FeedbackOverlay({ type, message, score, onComplete }: FeedbackOverlayProps) {
  const { playSuccess, playError, playLevelUp } = useSound();

  useEffect(() => {
    if (!type) return;

    // Play sound based on type
    if (type === 'success') playSuccess();
    else if (type === 'error') playError();
    else if (type === 'levelUp') playLevelUp();

    // Auto-dismiss after animation
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1500);

    return () => clearTimeout(timer);
  }, [type, playSuccess, playError, playLevelUp, onComplete]);

  const configs = {
    success: {
      icon: '&#10004;',
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
      borderColor: 'border-green-500/50',
      defaultMessage: 'Correct!',
    },
    error: {
      icon: '&#10006;',
      color: 'text-red-400',
      bgColor: 'bg-red-500/20',
      borderColor: 'border-red-500/50',
      defaultMessage: 'Try Again!',
    },
    levelUp: {
      icon: '&#11014;',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/20',
      borderColor: 'border-amber-500/50',
      defaultMessage: 'Level Up!',
    },
  };

  return (
    <AnimatePresence>
      {type && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', damping: 15, stiffness: 300 }}
            className={`
              flex flex-col items-center gap-4 p-8 rounded-3xl border
              ${configs[type].bgColor} ${configs[type].borderColor}
            `}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.1, type: 'spring', damping: 10 }}
              className={`text-6xl ${configs[type].color}`}
              dangerouslySetInnerHTML={{ __html: configs[type].icon }}
            />

            <motion.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className={`text-2xl font-bold ${configs[type].color}`}
            >
              {message || configs[type].defaultMessage}
            </motion.p>

            {score !== undefined && (
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex items-center gap-2"
              >
                <span className="text-white text-lg">+{score}</span>
                <span className="text-amber-400">&#9733;</span>
              </motion.div>
            )}

            {type === 'levelUp' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                transition={{ delay: 0.4, duration: 1, times: [0, 0.2, 0.8, 1] }}
                className="absolute inset-0 pointer-events-none"
              >
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{
                      x: '50%',
                      y: '50%',
                      scale: 0,
                    }}
                    animate={{
                      x: `${50 + Math.cos((i * 30 * Math.PI) / 180) * 100}%`,
                      y: `${50 + Math.sin((i * 30 * Math.PI) / 180) * 100}%`,
                      scale: [0, 1, 0],
                    }}
                    transition={{ duration: 0.8, delay: 0.3 + i * 0.03 }}
                    className="absolute w-2 h-2 bg-amber-400 rounded-full"
                    style={{ left: 0, top: 0 }}
                  />
                ))}
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
