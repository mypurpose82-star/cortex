import { useCallback } from 'react';
import { useGameStore, type GameMode } from '../stores/gameStore';
import { useUserStore } from '../stores/userStore';
import { calculateScore } from '../utils/calculateScore';

export function useGameState() {
  const gameStore = useGameStore();
  const userStore = useUserStore();

  const startNewGame = useCallback((mode: GameMode) => {
    gameStore.startGame(mode);
    userStore.updateStreak();
  }, [gameStore, userStore]);

  const completeRound = useCallback((accuracy: number) => {
    const { currentLevel, timeRemaining, currentMode } = gameStore;
    const { currentStreak } = userStore;

    if (!currentMode) return null;

    const scoreResult = calculateScore({
      accuracy,
      level: currentLevel,
      timeRemaining,
      streak: currentStreak,
      mode: currentMode,
    });

    gameStore.updateScore(scoreResult.totalScore);
    gameStore.recordAnswer(accuracy >= 80);
    userStore.addTokens(scoreResult.tokensEarned);
    userStore.updateCognitiveStats(currentMode, accuracy);

    if (accuracy >= 80) {
      gameStore.incrementLevel();
    }

    return scoreResult;
  }, [gameStore, userStore]);

  const finishGame = useCallback((success: boolean) => {
    gameStore.endGame(success);
    userStore.incrementGamesPlayed();

    if (gameStore.currentSession) {
      userStore.addCorrectAnswers(gameStore.currentSession.correctAnswers);
    }
  }, [gameStore, userStore]);

  const resetAndGoHome = useCallback(() => {
    gameStore.resetGame();
  }, [gameStore]);

  return {
    // State
    currentMode: gameStore.currentMode,
    gameState: gameStore.gameState,
    currentLevel: gameStore.currentLevel,
    currentScore: gameStore.currentScore,
    timeRemaining: gameStore.timeRemaining,
    currentSession: gameStore.currentSession,

    // Actions
    startNewGame,
    completeRound,
    finishGame,
    resetAndGoHome,
    setTimeRemaining: gameStore.setTimeRemaining,
    pauseGame: gameStore.pauseGame,
    resumeGame: gameStore.resumeGame,
    incrementLevel: gameStore.incrementLevel,
  };
}
