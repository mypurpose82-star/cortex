import { motion, AnimatePresence } from 'framer-motion';
import { useTokens } from '../../hooks/useTokens';
import { useState, useEffect } from 'react';

interface TokenDisplayProps {
  showAnimation?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function TokenDisplay({ showAnimation = true, size = 'md' }: TokenDisplayProps) {
  const { thinkTokens, formatTokens } = useTokens();
  const [prevTokens, setPrevTokens] = useState(thinkTokens);
  const [showDelta, setShowDelta] = useState(false);
  const [delta, setDelta] = useState(0);

  useEffect(() => {
    if (thinkTokens !== prevTokens && showAnimation) {
      setDelta(thinkTokens - prevTokens);
      setShowDelta(true);
      setPrevTokens(thinkTokens);

      const timer = setTimeout(() => setShowDelta(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [thinkTokens, prevTokens, showAnimation]);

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

  return (
    <div className="relative inline-flex items-center">
      <motion.div
        className={`
          flex items-center gap-2
          bg-gradient-to-r from-amber-500/20 to-yellow-500/20
          border border-amber-500/30
          rounded-full
          ${sizeClasses[size]}
        `}
        animate={showDelta ? { scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 0.3 }}
      >
        <span className={iconSizes[size]}>&#9733;</span>
        <motion.span
          key={thinkTokens}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-bold text-amber-400"
        >
          {formatTokens(thinkTokens)}
        </motion.span>
        <span className="text-amber-400/60 text-xs uppercase tracking-wide">TT</span>
      </motion.div>

      <AnimatePresence>
        {showDelta && delta !== 0 && (
          <motion.div
            initial={{ opacity: 0, y: 0, x: 0 }}
            animate={{ opacity: 1, y: -30, x: 10 }}
            exit={{ opacity: 0, y: -50 }}
            className={`
              absolute top-0 right-0
              font-bold
              ${delta > 0 ? 'text-green-400' : 'text-red-400'}
            `}
          >
            {delta > 0 ? '+' : ''}{delta}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
