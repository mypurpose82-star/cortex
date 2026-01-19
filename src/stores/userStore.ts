import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CognitiveStats {
  pattern: number;
  logic: number;
  memory: number;
  speed: number;
  creativity: number;
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: number;
}

interface UserStore {
  // Token system
  thinkTokens: number;
  lifetimeTokens: number;

  // Streak system
  currentStreak: number;
  longestStreak: number;
  lastPlayDate: string | null;
  streakFreezes: number;

  // Cognitive stats (0-100 for each area)
  cognitiveStats: CognitiveStats;

  // Progression
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  achievements: Achievement[];

  // Actions
  addTokens: (amount: number) => void;
  spendTokens: (amount: number) => boolean;
  updateStreak: () => void;
  useStreakFreeze: () => boolean;
  updateCognitiveStats: (area: keyof CognitiveStats, performance: number) => void;
  incrementGamesPlayed: () => void;
  addCorrectAnswers: (count: number) => void;
  unlockAchievement: (achievement: Omit<Achievement, 'unlockedAt'>) => void;
  resetProgress: () => void;
}

const getToday = () => new Date().toISOString().split('T')[0];

const isConsecutiveDay = (lastDate: string | null): boolean => {
  if (!lastDate) return false;
  const last = new Date(lastDate);
  const today = new Date(getToday());
  const diffTime = today.getTime() - last.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays === 1;
};

const isSameDay = (lastDate: string | null): boolean => {
  if (!lastDate) return false;
  return lastDate === getToday();
};

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      thinkTokens: 0,
      lifetimeTokens: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastPlayDate: null,
      streakFreezes: 1,
      cognitiveStats: {
        pattern: 50,
        logic: 50,
        memory: 50,
        speed: 50,
        creativity: 50,
      },
      totalGamesPlayed: 0,
      totalCorrectAnswers: 0,
      achievements: [],

      addTokens: (amount) => set((state) => ({
        thinkTokens: state.thinkTokens + amount,
        lifetimeTokens: state.lifetimeTokens + amount,
      })),

      spendTokens: (amount) => {
        const { thinkTokens } = get();
        if (thinkTokens >= amount) {
          set({ thinkTokens: thinkTokens - amount });
          return true;
        }
        return false;
      },

      updateStreak: () => {
        const { lastPlayDate, currentStreak, longestStreak } = get();
        const today = getToday();

        if (isSameDay(lastPlayDate)) {
          return; // Already played today
        }

        if (isConsecutiveDay(lastPlayDate)) {
          const newStreak = currentStreak + 1;
          set({
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, longestStreak),
            lastPlayDate: today,
          });
        } else {
          // Streak broken or first time
          set({
            currentStreak: 1,
            lastPlayDate: today,
          });
        }
      },

      useStreakFreeze: () => {
        const { streakFreezes } = get();
        if (streakFreezes > 0) {
          set({ streakFreezes: streakFreezes - 1 });
          return true;
        }
        return false;
      },

      updateCognitiveStats: (area, performance) => set((state) => {
        const currentValue = state.cognitiveStats[area];
        // Weighted moving average: 80% old value, 20% new performance
        const newValue = Math.min(100, Math.max(0, currentValue * 0.8 + performance * 0.2));
        return {
          cognitiveStats: {
            ...state.cognitiveStats,
            [area]: Math.round(newValue),
          },
        };
      }),

      incrementGamesPlayed: () => set((state) => ({
        totalGamesPlayed: state.totalGamesPlayed + 1,
      })),

      addCorrectAnswers: (count) => set((state) => ({
        totalCorrectAnswers: state.totalCorrectAnswers + count,
      })),

      unlockAchievement: (achievement) => {
        const { achievements } = get();
        if (!achievements.find((a) => a.id === achievement.id)) {
          set({
            achievements: [
              ...achievements,
              { ...achievement, unlockedAt: Date.now() },
            ],
          });
        }
      },

      resetProgress: () => set({
        thinkTokens: 0,
        lifetimeTokens: 0,
        currentStreak: 0,
        longestStreak: 0,
        lastPlayDate: null,
        streakFreezes: 1,
        cognitiveStats: {
          pattern: 50,
          logic: 50,
          memory: 50,
          speed: 50,
          creativity: 50,
        },
        totalGamesPlayed: 0,
        totalCorrectAnswers: 0,
        achievements: [],
      }),
    }),
    {
      name: 'cortex-user-storage',
    }
  )
);
