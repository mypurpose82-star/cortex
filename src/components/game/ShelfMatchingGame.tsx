import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  generateShelfChallenge,
  checkAllTargetsFound,
  countFoundTargets,
  type ShelfChallenge,
  type ShelfItem,
} from '../../utils/generateShelfItems';
import { useGameState } from '../../hooks/useGameState';
import { useSound } from '../../hooks/useSound';
import { FeedbackOverlay } from './FeedbackOverlay';

type GamePhase = 'ready' | 'playing' | 'success' | 'failed';

interface ShelfMatchingGameProps {
  onGameEnd: (success: boolean) => void;
}

export function ShelfMatchingGame({ onGameEnd }: ShelfMatchingGameProps) {
  const { currentLevel, setTimeRemaining, completeRound, currentScore } = useGameState();
  const { playClick, playSuccess, playError, playLevelUp } = useSound();

  const [phase, setPhase] = useState<GamePhase>('ready');
  const [challenge, setChallenge] = useState<ShelfChallenge | null>(null);
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [timeRemaining, setTime] = useState(30);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'levelUp' | null; score?: number }>({ type: null });
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [comboCount, setComboCount] = useState(0);
  const [lastFoundTime, setLastFoundTime] = useState(0);

  // Start new round
  const startRound = useCallback(() => {
    const newChallenge = generateShelfChallenge(currentLevel);
    setChallenge(newChallenge);
    setItems(newChallenge.items);
    setTime(newChallenge.timeLimit);
    setTimeRemaining(newChallenge.timeLimit);
    setPhase('playing');
    setComboCount(0);
  }, [currentLevel, setTimeRemaining]);

  // Initialize first round
  useEffect(() => {
    if (phase === 'ready') {
      const timer = setTimeout(() => startRound(), 500);
      return () => clearTimeout(timer);
    }
  }, [phase, startRound]);

  // Timer countdown
  useEffect(() => {
    if (phase !== 'playing' || timeRemaining <= 0) return;

    const interval = setInterval(() => {
      setTime((t) => {
        const newTime = t - 1;
        setTimeRemaining(newTime);
        if (newTime <= 0) {
          setPhase('failed');
          playError();
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, timeRemaining, setTimeRemaining, playError]);

  // Handle item tap
  const handleItemTap = useCallback((item: ShelfItem) => {
    if (phase !== 'playing' || !challenge || item.matched) return;

    playClick();

    if (item.emoji === challenge.targetEmoji) {
      // Correct item found!
      const now = Date.now();
      const isCombo = now - lastFoundTime < 1500;
      setLastFoundTime(now);

      if (isCombo) {
        setComboCount((c) => c + 1);
      } else {
        setComboCount(1);
      }

      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, matched: true } : i))
      );
      playSuccess();

      // Check if all found
      const updatedItems = items.map((i) => (i.id === item.id ? { ...i, matched: true } : i));
      if (checkAllTargetsFound(updatedItems, challenge.targetEmoji)) {
        // Level complete!
        const accuracy = 100;
        const bonus = Math.max(0, timeRemaining * 2);
        const comboBonus = comboCount * 5;
        const scoreResult = completeRound(accuracy);

        setRoundsCompleted((r) => r + 1);
        setPhase('success');

        if (scoreResult && scoreResult.tokensEarned > 3) {
          playLevelUp();
          setFeedback({ type: 'levelUp', score: scoreResult.tokensEarned + bonus + comboBonus });
        } else {
          setFeedback({ type: 'success', score: (scoreResult?.tokensEarned || 1) + bonus });
        }
      }
    } else {
      // Wrong item - brief shake feedback
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, selected: true } : i))
      );
      setTimeout(() => {
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, selected: false } : i))
        );
      }, 300);
      setComboCount(0);
    }
  }, [phase, challenge, items, timeRemaining, comboCount, lastFoundTime, playClick, playSuccess, playError, playLevelUp, completeRound]);

  // Handle feedback complete
  const handleFeedbackComplete = useCallback(() => {
    setFeedback({ type: null });

    if (roundsCompleted >= 5) {
      onGameEnd(true);
    } else {
      startRound();
    }
  }, [roundsCompleted, onGameEnd, startRound]);

  if (!challenge) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const foundCount = countFoundTargets(items, challenge.targetEmoji);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Header Bar - Like the reference game */}
      <div className="w-full max-w-md flex items-center justify-between bg-gradient-to-r from-amber-600 to-orange-500 rounded-2xl p-3 shadow-lg">
        {/* Level Badge */}
        <div className="flex items-center gap-2">
          <div className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
            Lv.{currentLevel}
          </div>
        </div>

        {/* Timer */}
        <div className={`text-2xl font-bold tabular-nums ${timeRemaining <= 10 ? 'text-red-200 animate-pulse' : 'text-white'}`}>
          {String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:{String(timeRemaining % 60).padStart(2, '0')}
        </div>

        {/* Score */}
        <div className="flex items-center gap-1">
          <span className="text-yellow-300 text-xl">⭐</span>
          <span className="text-white font-bold">{currentScore}</span>
        </div>
      </div>

      {/* Target indicator */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-slate-800 rounded-2xl p-4 flex items-center gap-4 shadow-lg border-2 border-indigo-500"
      >
        <span className="text-slate-400">Find all:</span>
        <span className="text-5xl">{challenge.targetEmoji}</span>
        <div className="bg-indigo-600 text-white font-bold px-3 py-1 rounded-full">
          {foundCount}/{challenge.targetCount}
        </div>
      </motion.div>

      {/* Combo indicator */}
      <AnimatePresence>
        {comboCount > 1 && (
          <motion.div
            initial={{ scale: 0, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0 }}
            className="text-amber-400 font-bold text-lg"
          >
            🔥 {comboCount}x COMBO!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shelf Grid */}
      <motion.div
        className="relative bg-amber-900/80 rounded-2xl p-3 shadow-2xl"
        style={{
          backgroundImage: 'linear-gradient(to bottom, #92400e 0%, #78350f 50%, #451a03 100%)',
        }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Shelf boards */}
        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${challenge.columns}, minmax(0, 1fr))`,
          }}
        >
          {items.map((item) => (
              <motion.button
                key={item.id}
                onClick={() => handleItemTap(item)}
                disabled={item.matched || phase !== 'playing'}
                whileHover={!item.matched ? { scale: 1.1, zIndex: 10 } : {}}
                whileTap={!item.matched ? { scale: 0.9 } : {}}
                animate={
                  item.selected
                    ? { x: [-5, 5, -5, 5, 0], transition: { duration: 0.3 } }
                    : item.matched
                    ? { scale: [1, 1.3, 0], opacity: [1, 1, 0], transition: { duration: 0.3 } }
                    : {}
                }
                className={`
                  relative w-12 h-12 sm:w-14 sm:h-14
                  flex items-center justify-center
                  text-3xl sm:text-4xl
                  rounded-lg
                  transition-all duration-150
                  ${item.matched ? 'opacity-0 pointer-events-none' : 'bg-amber-100/90 shadow-md hover:shadow-lg'}
                  ${item.selected ? 'bg-red-200' : ''}
                  ${item.emoji === challenge.targetEmoji && !item.matched ? 'cursor-pointer' : 'cursor-pointer'}
                `}
                style={{
                  boxShadow: item.matched ? 'none' : '0 2px 4px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.5)',
                }}
              >
                {!item.matched && item.emoji}

                {/* Found sparkle effect */}
                {item.matched && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.5, 0] }}
                    className="absolute inset-0 flex items-center justify-center text-4xl"
                  >
                    ✨
                  </motion.div>
                )}
              </motion.button>
          ))}
        </div>

        {/* Shelf dividers */}
        {Array.from({ length: challenge.rows - 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute left-0 right-0 h-2 bg-gradient-to-b from-amber-800 to-amber-950"
            style={{
              top: `${((i + 1) / challenge.rows) * 100}%`,
              transform: 'translateY(-50%)',
            }}
          />
        ))}
      </motion.div>

      {/* Progress dots */}
      <div className="flex gap-2 mt-2">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full transition-colors ${
              i < roundsCompleted
                ? 'bg-green-500'
                : i === roundsCompleted
                ? 'bg-indigo-500 animate-pulse'
                : 'bg-slate-600'
            }`}
          />
        ))}
      </div>

      {/* Feedback overlay */}
      <FeedbackOverlay
        type={feedback.type}
        score={feedback.score}
        onComplete={handleFeedbackComplete}
      />

      {/* Failed overlay */}
      <AnimatePresence>
        {phase === 'failed' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              className="bg-slate-800 rounded-3xl p-8 text-center border-2 border-red-500"
            >
              <div className="text-6xl mb-4">⏰</div>
              <h2 className="text-2xl font-bold text-red-400 mb-2">Time's Up!</h2>
              <p className="text-slate-400 mb-4">Found {foundCount}/{challenge.targetCount} items</p>
              <button
                onClick={() => onGameEnd(false)}
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-6 py-3 rounded-xl"
              >
                Try Again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
