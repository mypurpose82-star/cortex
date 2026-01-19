import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShelfMatchingGame } from '../game/ShelfMatchingGame';
import { SortingBattleGame } from '../game/SortingBattleGame';
import { Button } from '../ui/Button';
import { TokenDisplay } from '../ui/TokenDisplay';
import { useGameState } from '../../hooks/useGameState';
import { useSound } from '../../hooks/useSound';
import type { GameMode } from '../../stores/gameStore';

interface GameScreenProps {
  mode: GameMode;
  onExit: () => void;
}

type ScreenState = 'playing' | 'results';

export function GameScreen({ mode, onExit }: GameScreenProps) {
  const { currentScore, currentSession, finishGame, resetAndGoHome } = useGameState();
  const { playGameEnd } = useSound();
  const [screenState, setScreenState] = useState<ScreenState>('playing');

  const handleGameEnd = useCallback((success: boolean) => {
    finishGame(success);
    playGameEnd();
    setScreenState('results');
  }, [finishGame, playGameEnd]);

  const handlePlayAgain = useCallback(() => {
    resetAndGoHome();
    setScreenState('playing');
  }, [resetAndGoHome]);

  const handleGoHome = useCallback(() => {
    resetAndGoHome();
    onExit();
  }, [resetAndGoHome, onExit]);

  const modeInfo: Record<GameMode, { title: string; color: string }> = {
    pattern: { title: 'Goods Match', color: '#f59e0b' },
    logic: { title: 'Sorting Battle', color: '#8b5cf6' },
    memory: { title: 'Container Hunt', color: '#6366f1' },
    speed: { title: 'Speed Stock', color: '#ef4444' },
    creativity: { title: 'Mix & Match', color: '#10b981' },
  };

  const { title, color } = modeInfo[mode];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-950 px-4 py-6">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-6">
          <button
            onClick={handleGoHome}
            className="p-2 text-slate-400 hover:text-white transition-colors"
          >
            <span className="text-2xl">&#8592;</span>
          </button>

          <h1 className="text-xl font-bold" style={{ color }}>
            {title}
          </h1>

          <TokenDisplay size="sm" />
        </header>

        <AnimatePresence mode="wait">
          {screenState === 'playing' ? (
            <motion.div
              key="game"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {mode === 'pattern' && (
                <ShelfMatchingGame onGameEnd={handleGameEnd} />
              )}
              {mode === 'logic' && (
                <SortingBattleGame onGameEnd={handleGameEnd} />
              )}
              {/* Add other game modes here as they're implemented */}
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-6 py-8"
            >
              {/* Results Card */}
              <div className="w-full bg-slate-800/50 rounded-3xl p-8 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                  className="text-6xl mb-4"
                >
                  &#127942;
                </motion.div>

                <h2 className="text-2xl font-bold text-white mb-2">
                  Session Complete!
                </h2>

                <p className="text-slate-400 mb-6">
                  Great mental workout today!
                </p>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-slate-700/50 rounded-2xl p-4"
                  >
                    <div className="text-3xl font-bold text-white">
                      {currentScore}
                    </div>
                    <div className="text-sm text-slate-400">Total Score</div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-slate-700/50 rounded-2xl p-4"
                  >
                    <div className="text-3xl font-bold text-green-400">
                      {currentSession?.correctAnswers || 0}/{currentSession?.totalQuestions || 0}
                    </div>
                    <div className="text-sm text-slate-400">Correct</div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-slate-700/50 rounded-2xl p-4"
                  >
                    <div className="text-3xl font-bold text-indigo-400">
                      Lv.{currentSession?.level || 1}
                    </div>
                    <div className="text-sm text-slate-400">Level Reached</div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-slate-700/50 rounded-2xl p-4"
                  >
                    <div className="text-3xl font-bold text-amber-400 flex items-center justify-center gap-1">
                      <span>+{Math.floor(currentScore / 20)}</span>
                      <span className="text-xl">&#9733;</span>
                    </div>
                    <div className="text-sm text-slate-400">Tokens Earned</div>
                  </motion.div>
                </div>

                {/* Accuracy */}
                {currentSession && currentSession.totalQuestions > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="mb-6"
                  >
                    <div className="text-sm text-slate-400 mb-2">Accuracy</div>
                    <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${(currentSession.correctAnswers / currentSession.totalQuestions) * 100}%`,
                        }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                      />
                    </div>
                    <div className="text-right text-sm text-slate-400 mt-1">
                      {Math.round((currentSession.correctAnswers / currentSession.totalQuestions) * 100)}%
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="flex flex-col gap-3 w-full"
              >
                <Button onClick={handlePlayAgain} size="lg" className="w-full">
                  Play Again
                </Button>
                <Button
                  onClick={handleGoHome}
                  variant="secondary"
                  size="lg"
                  className="w-full"
                >
                  Back to Home
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
