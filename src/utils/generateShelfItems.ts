export interface ShelfItem {
  id: number;
  emoji: string;
  category: string;
  matched: boolean;
  selected: boolean;
}

export interface ShelfChallenge {
  items: ShelfItem[];
  columns: number;
  rows: number;
  targetCount: number;
  targetEmoji: string;
  timeLimit: number;
}

// Product categories with emojis
const PRODUCTS = {
  drinks: ['🥤', '🧃', '🥛', '🍺', '🍷', '🧋', '☕', '🍵', '🥃', '🍶'],
  snacks: ['🍪', '🍩', '🍫', '🍬', '🍭', '🧁', '🥨', '🍿', '🥜', '🌰'],
  fruits: ['🍎', '🍊', '🍋', '🍌', '🍇', '🍓', '🫐', '🍑', '🍒', '🥝'],
  toys: ['🧸', '🎮', '🎲', '🪀', '🎯', '🪁', '🏀', '⚽', '🎸', '🪆'],
  household: ['🧴', '🧼', '🪥', '🧽', '🧹', '🪣', '🧺', '🧻', '🪒', '🧷'],
  food: ['🍞', '🥐', '🥖', '🧀', '🥚', '🥓', '🌭', '🍕', '🍔', '🌮'],
  beauty: ['💄', '💅', '👄', '🧴', '✨', '💎', '👑', '🎀', '🌸', '🌺'],
  stationery: ['✏️', '📝', '📚', '📎', '✂️', '📏', '🖍️', '🖌️', '📐', '🗂️'],
};

const ALL_EMOJIS = Object.values(PRODUCTS).flat();

// Level configurations
const LEVEL_CONFIG: Record<number, { cols: number; rows: number; targetCount: number; distractors: number; time: number }> = {
  1: { cols: 4, rows: 3, targetCount: 3, distractors: 4, time: 30 },
  2: { cols: 4, rows: 4, targetCount: 3, distractors: 5, time: 30 },
  3: { cols: 5, rows: 4, targetCount: 4, distractors: 6, time: 35 },
  4: { cols: 5, rows: 4, targetCount: 4, distractors: 7, time: 35 },
  5: { cols: 5, rows: 5, targetCount: 5, distractors: 8, time: 40 },
  6: { cols: 6, rows: 5, targetCount: 5, distractors: 9, time: 40 },
  7: { cols: 6, rows: 5, targetCount: 6, distractors: 10, time: 45 },
  8: { cols: 6, rows: 6, targetCount: 6, distractors: 11, time: 45 },
  9: { cols: 7, rows: 6, targetCount: 7, distractors: 12, time: 50 },
  10: { cols: 7, rows: 6, targetCount: 8, distractors: 13, time: 50 },
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getRandomEmojis(count: number, exclude: string[] = []): string[] {
  const available = ALL_EMOJIS.filter(e => !exclude.includes(e));
  return shuffleArray(available).slice(0, count);
}

export function generateShelfChallenge(level: number): ShelfChallenge {
  const clampedLevel = Math.min(Math.max(level, 1), 10);
  const config = LEVEL_CONFIG[clampedLevel];
  const totalCells = config.cols * config.rows;

  // Pick a target emoji
  const targetEmoji = ALL_EMOJIS[Math.floor(Math.random() * ALL_EMOJIS.length)];

  // Get distractor emojis
  const distractorEmojis = getRandomEmojis(config.distractors, [targetEmoji]);

  // Create array with target items
  const itemEmojis: string[] = [];

  // Add target items
  for (let i = 0; i < config.targetCount; i++) {
    itemEmojis.push(targetEmoji);
  }

  // Fill rest with distractors (repeated to fill the grid)
  while (itemEmojis.length < totalCells) {
    const distractor = distractorEmojis[Math.floor(Math.random() * distractorEmojis.length)];
    itemEmojis.push(distractor);
  }

  // Shuffle all items
  const shuffledEmojis = shuffleArray(itemEmojis);

  // Create shelf items
  const items: ShelfItem[] = shuffledEmojis.map((emoji, index) => ({
    id: index,
    emoji,
    category: Object.entries(PRODUCTS).find(([_, emojis]) => emojis.includes(emoji))?.[0] || 'other',
    matched: false,
    selected: false,
  }));

  return {
    items,
    columns: config.cols,
    rows: config.rows,
    targetCount: config.targetCount,
    targetEmoji,
    timeLimit: config.time,
  };
}

export function checkAllTargetsFound(items: ShelfItem[], targetEmoji: string): boolean {
  return items
    .filter(item => item.emoji === targetEmoji)
    .every(item => item.matched);
}

export function countFoundTargets(items: ShelfItem[], targetEmoji: string): number {
  return items.filter(item => item.emoji === targetEmoji && item.matched).length;
}
