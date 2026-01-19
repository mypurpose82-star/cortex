import { create } from 'zustand';

export type GameMode = 'pattern' | 'logic' | 'memory' | 'speed' | 'creativity';
export type GameState = 'idle' | 'playing' | 'paused' | 'completed' | 'failed';

interface GameSession {
  mode: GameMode;
  score: number;
  level: number;
  startTime: number;
  endTime?: number;
  correctAnswers: number;
  totalQuestions: number;
}

interface GameStore {
  currentMode: GameMode | null;
  gameState: GameState;
  currentLevel: number;
  currentScore: number;
  timeRemaining: number;
  currentSession: GameSession | null;
  sessionHistory: GameSession[];

  // Actions
  startGame: (mode: GameMode) => void;
  endGame: (success: boolean) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  updateScore: (points: number) => void;
  setTimeRemaining: (time: number) => void;
  incrementLevel: () => void;
  recordAnswer: (correct: boolean) => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  currentMode: null,
  gameState: 'idle',
  currentLevel: 1,
  currentScore: 0,
  timeRemaining: 30,
  currentSession: null,
  sessionHistory: [],

  startGame: (mode) => {
    const session: GameSession = {
      mode,
      score: 0,
      level: 1,
      startTime: Date.now(),
      correctAnswers: 0,
      totalQuestions: 0,
    };
    set({
      currentMode: mode,
      gameState: 'playing',
      currentLevel: 1,
      currentScore: 0,
      timeRemaining: 30,
      currentSession: session,
    });
  },

  endGame: (success) => {
    const { currentSession, sessionHistory } = get();
    if (currentSession) {
      const completedSession = {
        ...currentSession,
        endTime: Date.now(),
        score: get().currentScore,
        level: get().currentLevel,
      };
      set({
        gameState: success ? 'completed' : 'failed',
        currentSession: completedSession,
        sessionHistory: [...sessionHistory, completedSession],
      });
    }
  },

  pauseGame: () => set({ gameState: 'paused' }),

  resumeGame: () => set({ gameState: 'playing' }),

  updateScore: (points) => set((state) => ({
    currentScore: state.currentScore + points,
    currentSession: state.currentSession
      ? { ...state.currentSession, score: state.currentSession.score + points }
      : null,
  })),

  setTimeRemaining: (time) => set({ timeRemaining: time }),

  incrementLevel: () => set((state) => ({
    currentLevel: state.currentLevel + 1,
    currentSession: state.currentSession
      ? { ...state.currentSession, level: state.currentLevel + 1 }
      : null,
  })),

  recordAnswer: (correct) => set((state) => ({
    currentSession: state.currentSession
      ? {
          ...state.currentSession,
          correctAnswers: state.currentSession.correctAnswers + (correct ? 1 : 0),
          totalQuestions: state.currentSession.totalQuestions + 1,
        }
      : null,
  })),

  resetGame: () => set({
    currentMode: null,
    gameState: 'idle',
    currentLevel: 1,
    currentScore: 0,
    timeRemaining: 30,
    currentSession: null,
  }),
}));
