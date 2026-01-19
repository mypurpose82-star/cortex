export interface PatternCell {
  id: number;
  color: string;
  isTarget: boolean;
}

export interface PatternChallenge {
  grid: PatternCell[];
  gridSize: number;
  targetPattern: number[];
  displayTime: number;
}

const COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#84cc16', // Lime
];

const GRID_SIZES: Record<number, number> = {
  1: 3,  // 3x3
  2: 3,
  3: 4,  // 4x4
  4: 4,
  5: 5,  // 5x5
  6: 5,
  7: 6,  // 6x6
  8: 6,
  9: 6,
  10: 7, // 7x7
};

const TARGET_COUNTS: Record<number, number> = {
  1: 3,
  2: 3,
  3: 4,
  4: 4,
  5: 5,
  6: 5,
  7: 6,
  8: 6,
  9: 7,
  10: 7,
};

const DISPLAY_TIMES: Record<number, number> = {
  1: 3000,
  2: 2500,
  3: 2500,
  4: 2000,
  5: 2000,
  6: 1500,
  7: 1500,
  8: 1200,
  9: 1200,
  10: 1000,
};

export function generatePatternChallenge(level: number): PatternChallenge {
  const clampedLevel = Math.min(Math.max(level, 1), 10);
  const gridSize = GRID_SIZES[clampedLevel];
  const targetCount = TARGET_COUNTS[clampedLevel];
  const displayTime = DISPLAY_TIMES[clampedLevel];
  const totalCells = gridSize * gridSize;

  // Generate random target positions
  const targetIndices = new Set<number>();
  while (targetIndices.size < targetCount) {
    targetIndices.add(Math.floor(Math.random() * totalCells));
  }
  const targetPattern = Array.from(targetIndices).sort((a, b) => a - b);

  // Pick a random color for the pattern
  const patternColor = COLORS[Math.floor(Math.random() * COLORS.length)];
  const bgColor = '#1e293b'; // slate-800

  // Generate the grid
  const grid: PatternCell[] = Array.from({ length: totalCells }, (_, i) => ({
    id: i,
    color: targetIndices.has(i) ? patternColor : bgColor,
    isTarget: targetIndices.has(i),
  }));

  return {
    grid,
    gridSize,
    targetPattern,
    displayTime,
  };
}

export function checkPatternMatch(
  targetPattern: number[],
  selectedCells: number[]
): { correct: boolean; accuracy: number } {
  const targetSet = new Set(targetPattern);

  let correctSelections = 0;
  let incorrectSelections = 0;

  selectedCells.forEach((cell) => {
    if (targetSet.has(cell)) {
      correctSelections++;
    } else {
      incorrectSelections++;
    }
  });

  const missedTargets = targetPattern.length - correctSelections;
  const totalErrors = incorrectSelections + missedTargets;
  const accuracy = Math.max(0, 100 - (totalErrors / targetPattern.length) * 100);

  // Consider it correct if accuracy is above 80%
  const correct = accuracy >= 80 && correctSelections >= targetPattern.length * 0.8;

  return { correct, accuracy: Math.round(accuracy) };
}
