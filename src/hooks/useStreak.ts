import { useMemo } from 'react';
import { useUserStore } from '../stores/userStore';

export type StreakStatus = 'new' | 'active' | 'pending' | 'broken';

export function useStreak() {
  const {
    currentStreak,
    longestStreak,
    lastPlayDate,
    streakFreezes,
    updateStreak,
    useStreakFreeze,
  } = useUserStore();

  const streakStatus: StreakStatus = useMemo(() => {
    if (!lastPlayDate) return 'new';

    const today = new Date().toISOString().split('T')[0];
    const last = new Date(lastPlayDate);
    const todayDate = new Date(today);
    const diffTime = todayDate.getTime() - last.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'active'; // Played today
    if (diffDays === 1) return 'pending'; // Need to play today to maintain
    return 'broken'; // Streak is broken
  }, [lastPlayDate]);

  const streakMessage = useMemo(() => {
    switch (streakStatus) {
      case 'new':
        return 'Start your streak today!';
      case 'active':
        return `${currentStreak} day streak!`;
      case 'pending':
        return 'Play now to keep your streak!';
      case 'broken':
        return 'Start a new streak!';
      default:
        return '';
    }
  }, [streakStatus, currentStreak]);

  const nextMilestone = useMemo(() => {
    const milestones = [3, 7, 14, 30, 60, 90, 180, 365];
    return milestones.find((m) => m > currentStreak) || currentStreak + 30;
  }, [currentStreak]);

  return {
    currentStreak,
    longestStreak,
    streakFreezes,
    streakStatus,
    streakMessage,
    nextMilestone,
    updateStreak,
    useStreakFreeze,
  };
}
