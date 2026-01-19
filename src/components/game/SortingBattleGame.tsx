import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSound } from '../../hooks/useSound';
import { useGameState } from '../../hooks/useGameState';
import { FeedbackOverlay } from './FeedbackOverlay';

interface SortingBattleGameProps {
  onGameEnd: (success: boolean) => void;
}

// Product groups with size variants (small, medium, large)
const PRODUCT_SETS = [
  { name: 'Bottles', items: ['🧴', '🧴', '🧴'], sizes: ['S', 'M', 'L'] },
  { name: 'Cups', items: ['🥤', '🥤', '🥤'], sizes: ['S', 'M', 'L'] },
  { name: 'Boxes', items: ['📦', '📦', '📦'], sizes: ['S', 'M', 'L'] },
  { name: 'Bags', items: ['🛍️', '🛍️', '🛍️'], sizes: ['S', 'M', 'L'] },
  { name: 'Jars', items: ['🫙', '🫙', '🫙'], sizes: ['S', 'M', 'L'] },
  { name: 'Cans', items: ['🥫', '🥫', '🥫'], sizes: ['S', 'M', 'L'] },
];

// Distractor items
const DISTRACTORS = ['🍎', '🍊', '🍋', '🍌', '🍇', '🍓', '🧁', '🍩', '🍪', '🍫', '🧸', '🎮', '📚', '✏️', '🧼', '🪥'];

interface ShelfItem {
  id: number;
  emoji: string;
  size: 'S' | 'M' | 'L' | null;
  scale: number;
  isTarget: boolean;
  found: boolean;
  order: number; // 1, 2, 3 for targets
}

interface Challenge {
  items: ShelfItem[];
  targetSet: typeof PRODUCT_SETS[0];
  sortOrder: 'asc' | 'desc'; // Small to Large or Large to Small
  cols: number;
  rows: number;
}

type GamePhase = 'ready' | 'playing' | 'success' | 'failed';

function generateChallenge(level: number): Challenge {
  const cols = Math.min(6, 4 + Math.floor(level / 3));
  const rows = Math.min(5, 3 + Math.floor(level / 4));
  const totalCells = cols * rows;

  // Pick a random product set
  const targetSet = PRODUCT_SETS[Math.floor(Math.random() * PRODUCT_SETS.length)];
  const sortOrder = Math.random() > 0.5 ? 'asc' : 'desc';

  // Create target items (3 sizes)
  const targets: ShelfItem[] = [
    { id: 0, emoji: targetSet.items[0], size: 'S', scale: 0.7, isTarget: true, found: false, order: sortOrder === 'asc' ? 1 : 3 },
    { id: 1, emoji: targetSet.items[1], size: 'M', scale: 0.85, isTarget: true, found: false, order: 2 },
    { id: 2, emoji: targetSet.items[2], size: 'L', scale: 1.0, isTarget: true, found: false, order: sortOrder === 'asc' ? 3 : 1 },
  ];

  // Create distractor items
  const distractorCount = totalCells - 3;
  const distractors: ShelfItem[] = [];
  for (let i = 0; i < distractorCount; i++) {
    const emoji = DISTRACTORS[Math.floor(Math.random() * DISTRACTORS.length)];
    distractors.push({
      id: i + 3,
      emoji,
      size: null,
      scale: 0.8 + Math.random() * 0.2,
      isTarget: false,
      found: false,
      order: 0,
    });
  }

  // Combine and shuffle
  const allItems = [...targets, ...distractors];
  for (let i = allItems.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allItems[i], allItems[j]] = [allItems[j], allItems[i]];
  }

  // Reassign IDs after shuffle
  allItems.forEach((item, idx) => {
    item.id = idx;
  });

  return { items: allItems, targetSet, sortOrder, cols, rows };
}

export function SortingBattleGame({ onGameEnd }: SortingBattleGameProps) {
  const { playClick, playSuccess, playError } = useSound();
  const { completeRound } = useGameState();

  const [phase, setPhase] = useState<GamePhase>('ready');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [nextExpectedOrder, setNextExpectedOrder] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'levelUp' | null; score?: number }>({ type: null });
  const [combo, setCombo] = useState(0);
  const [countdown, setCountdown] = useState(3);

  // Start new round
  const startRound = useCallback(() => {
    const newChallenge = generateChallenge(level);
    setChallenge(newChallenge);
    setItems(newChallenge.items);
    setNextExpectedOrder(1);
    setTimeRemaining(Math.max(20, 35 - level * 2));
    setPhase('playing');
  }, [level]);

  // Countdown
  useEffect(() => {
    if (phase !== 'ready') return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      startRound();
    }
  }, [phase, countdown, startRound]);

  // Timer
  useEffect(() => {
    if (phase !== 'playing' || timeRemaining <= 0) return;

    const interval = setInterval(() => {
      setTimeRemaining(t => {
        if (t <= 1) {
          setPhase('failed');
          playError();
          setTimeout(() => onGameEnd(false), 1500);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, timeRemaining, playError, onGameEnd]);

  // Handle item tap
  const handleItemTap = useCallback((item: ShelfItem) => {
    if (phase !== 'playing' || item.found) return;

    playClick();

    if (item.isTarget && item.order === nextExpectedOrder) {
      // Correct tap!
      setItems(prev => prev.map(i =>
        i.id === item.id ? { ...i, found: true } : i
      ));
      setNextExpectedOrder(prev => prev + 1);
      setCombo(c => c + 1);
      playSuccess();

      // Check if all found
      if (nextExpectedOrder === 3) {
        // Round complete!
        const bonusScore = Math.max(0, timeRemaining * 3) + combo * 10;
        const roundScore = 100 + bonusScore;
        setScore(s => s + roundScore);
        setRoundsCompleted(r => r + 1);
        completeRound(100);

        if (roundsCompleted + 1 >= 5) {
          // Game complete
          setFeedback({ type: 'levelUp', score: roundScore });
          setPhase('success');
        } else {
          setLevel(l => l + 1);
          setFeedback({ type: 'success', score: roundScore });
        }
      }
    } else if (item.isTarget) {
      // Wrong order
      setItems(prev => prev.map(i =>
        i.id === item.id ? { ...i, found: false } : i
      ));
      setCombo(0);
      // Visual shake feedback handled in animation
    }
  }, [phase, nextExpectedOrder, timeRemaining, combo, roundsCompleted, playClick, playSuccess, completeRound]);

  // Feedback complete
  const handleFeedbackComplete = useCallback(() => {
    setFeedback({ type: null });

    if (roundsCompleted >= 5) {
      onGameEnd(true);
    } else {
      startRound();
    }
  }, [roundsCompleted, onGameEnd, startRound]);

  // Countdown screen
  if (phase === 'ready') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <motion.div
          key={countdown}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          className="text-8xl font-bold text-purple-400"
        >
          {countdown || 'GO!'}
        </motion.div>
        <p className="mt-4 text-slate-400">Tap items in order by size!</p>
      </div>
    );
  }

  if (!challenge) return null;

  const foundCount = items.filter(i => i.isTarget && i.found).length;

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Header Bar */}
      <div className="w-full max-w-md flex items-center justify-between bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-3 shadow-lg">
        <div className="flex items-center gap-2">
          <div className="bg-purple-800 text-white text-xs font-bold px-2 py-1 rounded">
            Lv.{level}
          </div>
          {combo > 1 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded"
            >
              {combo}x
            </motion.div>
          )}
        </div>

        <div className={`text-2xl font-bold tabular-nums ${timeRemaining <= 10 ? 'text-red-300 animate-pulse' : 'text-white'}`}>
          {String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:{String(timeRemaining % 60).padStart(2, '0')}
        </div>

        <div className="flex items-center gap-1">
          <span className="text-yellow-300 text-xl">⭐</span>
          <span className="text-white font-bold">{score}</span>
        </div>
      </div>

      {/* Target indicator */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-slate-800 rounded-2xl p-4 flex items-center gap-4 shadow-lg border-2 border-purple-500"
      >
        <span className="text-slate-400 text-sm">Find & tap in order:</span>
        <div className="flex items-end gap-2">
          {challenge.sortOrder === 'asc' ? (
            <>
              <div className={`text-2xl ${nextExpectedOrder > 1 ? 'opacity-30' : 'animate-pulse'}`} style={{ transform: 'scale(0.7)' }}>
                {challenge.targetSet.items[0]}
              </div>
              <span className="text-slate-500">→</span>
              <div className={`text-3xl ${nextExpectedOrder > 2 ? 'opacity-30' : nextExpectedOrder === 2 ? 'animate-pulse' : ''}`} style={{ transform: 'scale(0.85)' }}>
                {challenge.targetSet.items[1]}
              </div>
              <span className="text-slate-500">→</span>
              <div className={`text-4xl ${nextExpectedOrder === 3 ? 'animate-pulse' : ''}`}>
                {challenge.targetSet.items[2]}
              </div>
            </>
          ) : (
            <>
              <div className={`text-4xl ${nextExpectedOrder > 1 ? 'opacity-30' : 'animate-pulse'}`}>
                {challenge.targetSet.items[2]}
              </div>
              <span className="text-slate-500">→</span>
              <div className={`text-3xl ${nextExpectedOrder > 2 ? 'opacity-30' : nextExpectedOrder === 2 ? 'animate-pulse' : ''}`} style={{ transform: 'scale(0.85)' }}>
                {challenge.targetSet.items[1]}
              </div>
              <span className="text-slate-500">→</span>
              <div className={`text-2xl ${nextExpectedOrder === 3 ? 'animate-pulse' : ''}`} style={{ transform: 'scale(0.7)' }}>
                {challenge.targetSet.items[0]}
              </div>
            </>
          )}
        </div>
        <div className="bg-purple-600 text-white font-bold px-3 py-1 rounded-full text-sm">
          {foundCount}/3
        </div>
      </motion.div>

      {/* Shelf Grid */}
      <motion.div
        className="relative bg-amber-900/80 rounded-2xl p-3 shadow-2xl"
        style={{
          backgroundImage: 'linear-gradient(to bottom, #92400e 0%, #78350f 50%, #451a03 100%)',
        }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${challenge.cols}, minmax(0, 1fr))`,
          }}
        >
          {items.map((item) => (
            <motion.button
              key={item.id}
              onClick={() => handleItemTap(item)}
              disabled={item.found || phase !== 'playing'}
              whileHover={!item.found ? { scale: 1.15, zIndex: 10 } : {}}
              whileTap={!item.found ? { scale: 0.9 } : {}}
              animate={
                item.found
                  ? { scale: [1, 1.3, 0], opacity: [1, 1, 0] }
                  : {}
              }
              transition={{ duration: 0.3 }}
              className={`
                relative w-14 h-14 sm:w-16 sm:h-16
                flex items-center justify-center
                rounded-xl
                transition-all duration-150
                ${item.found
                  ? 'opacity-0 pointer-events-none'
                  : 'bg-amber-100/90 shadow-md hover:shadow-xl cursor-pointer'
                }
              `}
              style={{
                boxShadow: item.found ? 'none' : '0 3px 6px rgba(0,0,0,0.3), inset 0 2px 0 rgba(255,255,255,0.5)',
              }}
            >
              {!item.found && (
                <span
                  className="text-3xl sm:text-4xl"
                  style={{ transform: `scale(${item.scale})` }}
                >
                  {item.emoji}
                </span>
              )}
              {item.isTarget && !item.found && (
                <div
                  className="absolute -top-1 -right-1 w-5 h-5 bg-purple-500 rounded-full text-white text-xs font-bold flex items-center justify-center shadow"
                >
                  {item.size}
                </div>
              )}
              {item.found && (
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
                ? 'bg-purple-500 animate-pulse'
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
              <p className="text-slate-400 mb-4">Found {foundCount}/3 items</p>
              <button
                onClick={() => onGameEnd(false)}
                className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-6 py-3 rounded-xl"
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
