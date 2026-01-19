import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generatePatternChallenge, checkPatternMatch, type PatternChallenge } from '../../utils/generatePattern';
import { useGameState } from '../../hooks/useGameState';
import { useSound } from '../../hooks/useSound';
import { GameTimer } from './GameTimer';
import { FeedbackOverlay } from './FeedbackOverlay';
import { Button } from '../ui/Button';

type GamePhase = 'countdown' | 'memorize' | 'recall' | 'feedback' | 'complete';

interface PatternGameProps {
  onGameEnd: (success: boolean) => void;
}

export function PatternGame({ onGameEnd }: PatternGameProps) {
  const { currentLevel, timeRemaining, setTimeRemaining, completeRound, currentScore } = useGameState();
  const { playClick, playGameStart } = useSound();

  const [phase, setPhase] = useState<GamePhase>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [challenge, setChallenge] = useState<PatternChallenge | null>(null);
  const [selectedCells, setSelectedCells] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'levelUp' | null; score?: number }>({ type: null });
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Initialize new challenge
  const startNewRound = useCallback(() => {
    const newChallenge = generatePatternChallenge(currentLevel);
    setChallenge(newChallenge);
    setSelectedCells(new Set());
    setPhase('memorize');

    // After display time, switch to recall phase
    setTimeout(() => {
      setPhase('recall');
      setIsTimerRunning(true);
    }, newChallenge.displayTime);
  }, [currentLevel]);

  // Countdown phase
  useEffect(() => {
    if (phase !== 'countdown') return;

    if (countdown === 3) {
      playGameStart();
    }

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      startNewRound();
    }
  }, [phase, countdown, startNewRound, playGameStart]);

  // Handle cell selection
  const handleCellClick = useCallback((cellId: number) => {
    if (phase !== 'recall') return;

    playClick();
    setSelectedCells((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(cellId)) {
        newSet.delete(cellId);
      } else {
        newSet.add(cellId);
      }
      return newSet;
    });
  }, [phase, playClick]);

  // Submit answer
  const handleSubmit = useCallback(() => {
    if (!challenge || phase !== 'recall') return;

    setIsTimerRunning(false);
    const { correct, accuracy } = checkPatternMatch(
      challenge.targetPattern,
      Array.from(selectedCells)
    );

    const scoreResult = completeRound(accuracy);
    setRoundsCompleted((prev) => prev + 1);

    if (correct && scoreResult) {
      setFeedback({
        type: accuracy === 100 ? 'levelUp' : 'success',
        score: scoreResult.tokensEarned,
      });
    } else {
      setFeedback({ type: 'error' });
    }

    setPhase('feedback');
  }, [challenge, phase, selectedCells, completeRound]);

  // Time's up
  const handleTimeUp = useCallback(() => {
    if (phase === 'recall') {
      handleSubmit();
    }
  }, [phase, handleSubmit]);

  // After feedback, continue or end
  const handleFeedbackComplete = useCallback(() => {
    setFeedback({ type: null });

    // Play 5 rounds then end
    if (roundsCompleted >= 5) {
      setPhase('complete');
      onGameEnd(true);
    } else {
      // Reset timer and start new round
      setTimeRemaining(30);
      startNewRound();
    }
  }, [roundsCompleted, onGameEnd, setTimeRemaining, startNewRound]);

  // Render countdown
  if (phase === 'countdown') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <motion.div
          key={countdown}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          className="text-8xl font-bold text-indigo-400"
        >
          {countdown || 'GO!'}
        </motion.div>
        <p className="mt-4 text-slate-400">Get ready to memorize the pattern!</p>
      </div>
    );
  }

  // Render game grid
  if (!challenge) return null;

  const { grid, gridSize, targetPattern } = challenge;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-md">
        <div className="flex flex-col">
          <span className="text-sm text-slate-400">Level</span>
          <span className="text-2xl font-bold text-white">{currentLevel}</span>
        </div>

        <GameTimer
          duration={30}
          timeRemaining={timeRemaining}
          isRunning={isTimerRunning}
          onTick={setTimeRemaining}
          onComplete={handleTimeUp}
        />

        <div className="flex flex-col items-end">
          <span className="text-sm text-slate-400">Score</span>
          <span className="text-2xl font-bold text-amber-400">{currentScore}</span>
        </div>
      </div>

      {/* Phase indicator */}
      <div className="text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={phase}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`text-lg font-medium ${
              phase === 'memorize' ? 'text-amber-400' : 'text-indigo-400'
            }`}
          >
            {phase === 'memorize' ? 'Memorize this pattern!' : 'Tap the cells you remember!'}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Game Grid */}
      <motion.div
        className="grid gap-2 p-4 bg-slate-800/50 rounded-2xl"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
        }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        {grid.map((cell) => {
          const isSelected = selectedCells.has(cell.id);
          const showPattern = phase === 'memorize';
          const showSelection = phase === 'recall';

          return (
            <motion.button
              key={cell.id}
              onClick={() => handleCellClick(cell.id)}
              disabled={phase !== 'recall'}
              whileHover={phase === 'recall' ? { scale: 1.05 } : {}}
              whileTap={phase === 'recall' ? { scale: 0.95 } : {}}
              className={`
                w-12 h-12 sm:w-14 sm:h-14 rounded-xl
                transition-all duration-200
                ${phase === 'recall' ? 'cursor-pointer' : 'cursor-default'}
              `}
              style={{
                backgroundColor: showPattern
                  ? cell.color
                  : showSelection && isSelected
                  ? '#6366f1'
                  : '#334155',
                boxShadow: showPattern && cell.isTarget
                  ? `0 0 20px ${cell.color}`
                  : isSelected
                  ? '0 0 15px #6366f1'
                  : 'none',
              }}
            >
              {showSelection && isSelected && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-white text-lg"
                >
                  &#10004;
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </motion.div>

      {/* Submit button */}
      {phase === 'recall' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            onClick={handleSubmit}
            size="lg"
            disabled={selectedCells.size === 0}
          >
            Submit ({selectedCells.size}/{targetPattern.length})
          </Button>
        </motion.div>
      )}

      {/* Round progress */}
      <div className="flex gap-2">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full ${
              i < roundsCompleted
                ? 'bg-green-500'
                : i === roundsCompleted
                ? 'bg-indigo-500'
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
    </div>
  );
}
