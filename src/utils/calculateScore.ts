import type { GameMode } from '../stores/gameStore';

interface ScoreParams {
  accuracy: number; // 0-100
  level: number;
  timeRemaining: number; // seconds
  streak: number;
  mode: GameMode;
}

interface ScoreResult {
  baseScore: number;
  levelBonus: number;
  timeBonus: number;
  streakBonus: number;
  totalScore: number;
  tokensEarned: number;
}

const MODE_MULTIPLIERS: Record<GameMode, number> = {
  pattern: 1.0,
  logic: 1.2,
  memory: 1.1,
  speed: 0.9,
  creativity: 1.3,
};

export function calculateScore(params: ScoreParams): ScoreResult {
  const { accuracy, level, timeRemaining, streak, mode } = params;

  // Base score from accuracy (0-100 points)
  const baseScore = Math.round(accuracy);

  // Level bonus (10 points per level)
  const levelBonus = level * 10;

  // Time bonus (1 point per second remaining, max 30)
  const timeBonus = Math.min(30, Math.max(0, timeRemaining));

  // Streak bonus (5% per streak day, max 50%)
  const streakMultiplier = Math.min(0.5, streak * 0.05);
  const streakBonus = Math.round((baseScore + levelBonus + timeBonus) * streakMultiplier);

  // Apply mode multiplier
  const modeMultiplier = MODE_MULTIPLIERS[mode];
  const rawTotal = baseScore + levelBonus + timeBonus + streakBonus;
  const totalScore = Math.round(rawTotal * modeMultiplier);

  // Token calculation (1 token per 20 points, minimum 1 for completion)
  const tokensEarned = Math.max(1, Math.floor(totalScore / 20));

  return {
    baseScore,
    levelBonus,
    timeBonus,
    streakBonus,
    totalScore,
    tokensEarned,
  };
}

export function calculateTokenReward(params: {
  gamesCompleted: number;
  averageAccuracy: number;
  streak: number;
  perfectRounds: number;
}): number {
  const { gamesCompleted, averageAccuracy, streak, perfectRounds } = params;

  let tokens = 0;

  // Base tokens for completion
  tokens += gamesCompleted * 5;

  // Accuracy bonus
  if (averageAccuracy >= 90) tokens += 10;
  else if (averageAccuracy >= 70) tokens += 5;

  // Streak bonus
  tokens += Math.min(20, streak * 2);

  // Perfect round bonus
  tokens += perfectRounds * 3;

  return tokens;
}

export function getLevelUpThreshold(currentLevel: number): number {
  // Points needed to level up increases with level
  return currentLevel * 100 + 50;
}
