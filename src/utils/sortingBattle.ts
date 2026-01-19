// Sorting Battle - Panel de Pon / Tetris Attack style puzzle game
// Core mechanic: Swap tiles and clear monotonic sequences (ascending or descending)

export interface Tile {
  id: number;
  value: number; // -1 = empty, -2 = garbage, 0-9 = number
  row: number;
  col: number;
  selected: boolean;
  clearing: boolean;
  falling: boolean;
}

export interface GridState {
  tiles: Tile[][];
  rows: number;
  cols: number;
}

export interface Selection {
  tiles: Tile[];
  direction: 'horizontal' | 'vertical' | null;
  isMonotonic: boolean;
  isAscending: boolean | null;
}

export interface GameConfig {
  rows: number;
  cols: number;
  minMatchLength: number;
  numberRange: number; // 0 to numberRange-1
  baseScore: number;
  lengthBonus: number;
  pushInterval: number; // ticks between row pushes
  initialFillPercent: number;
}

export const DEFAULT_CONFIG: GameConfig = {
  rows: 10,
  cols: 6,
  minMatchLength: 3,
  numberRange: 6, // Numbers 1-6 (like colored blocks)
  baseScore: 50,
  lengthBonus: 25,
  pushInterval: 8000, // ms between row pushes
  initialFillPercent: 0.5,
};

// Tile colors for visual representation
export const TILE_COLORS: Record<number, { bg: string; text: string; emoji: string }> = {
  1: { bg: '#ef4444', text: '#fff', emoji: '🔴' },  // Red
  2: { bg: '#f59e0b', text: '#fff', emoji: '🟠' },  // Orange
  3: { bg: '#eab308', text: '#fff', emoji: '🟡' },  // Yellow
  4: { bg: '#22c55e', text: '#fff', emoji: '🟢' },  // Green
  5: { bg: '#3b82f6', text: '#fff', emoji: '🔵' },  // Blue
  6: { bg: '#8b5cf6', text: '#fff', emoji: '🟣' },  // Purple
};

// Create an empty grid
export function createEmptyGrid(rows: number, cols: number): GridState {
  const tiles: Tile[][] = [];
  let id = 0;

  for (let r = 0; r < rows; r++) {
    const row: Tile[] = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        id: id++,
        value: -1, // empty
        row: r,
        col: c,
        selected: false,
        clearing: false,
        falling: false,
      });
    }
    tiles.push(row);
  }

  return { tiles, rows, cols };
}

// Generate a random tile value
export function randomTileValue(range: number): number {
  return Math.floor(Math.random() * range) + 1;
}

// Initialize grid with random tiles (bottom portion filled)
export function initializeGrid(config: GameConfig): GridState {
  const grid = createEmptyGrid(config.rows, config.cols);
  const fillRows = Math.floor(config.rows * config.initialFillPercent);

  // Fill bottom rows
  for (let r = config.rows - fillRows; r < config.rows; r++) {
    for (let c = 0; c < config.cols; c++) {
      grid.tiles[r][c].value = randomTileValue(config.numberRange);
    }
  }

  return grid;
}

// Check if two tiles are adjacent
export function areAdjacent(t1: Tile, t2: Tile): boolean {
  const rowDiff = Math.abs(t1.row - t2.row);
  const colDiff = Math.abs(t1.col - t2.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

// Swap two tiles
export function swapTiles(grid: GridState, t1: Tile, t2: Tile): GridState {
  const newTiles = grid.tiles.map(row => row.map(tile => ({ ...tile })));

  const temp = newTiles[t1.row][t1.col].value;
  newTiles[t1.row][t1.col].value = newTiles[t2.row][t2.col].value;
  newTiles[t2.row][t2.col].value = temp;

  return { ...grid, tiles: newTiles };
}

// Check if a sequence is monotonic (ascending or descending)
export function checkMonotonic(values: number[]): { isMonotonic: boolean; isAscending: boolean | null } {
  if (values.length < 2) return { isMonotonic: true, isAscending: null };

  // Filter out empty/garbage tiles
  const validValues = values.filter(v => v > 0);
  if (validValues.length < 2) return { isMonotonic: true, isAscending: null };

  let isAscending = true;
  let isDescending = true;

  for (let i = 1; i < validValues.length; i++) {
    if (validValues[i] < validValues[i - 1]) isAscending = false;
    if (validValues[i] > validValues[i - 1]) isDescending = false;
  }

  const isMonotonic = isAscending || isDescending;
  return {
    isMonotonic,
    isAscending: isMonotonic ? isAscending : null,
  };
}

// Validate a selection of tiles
export function validateSelection(tiles: Tile[]): Selection {
  if (tiles.length === 0) {
    return { tiles: [], direction: null, isMonotonic: false, isAscending: null };
  }

  // Check if all tiles are in a line
  const allSameRow = tiles.every(t => t.row === tiles[0].row);
  const allSameCol = tiles.every(t => t.col === tiles[0].col);

  if (!allSameRow && !allSameCol) {
    return { tiles, direction: null, isMonotonic: false, isAscending: null };
  }

  const direction: 'horizontal' | 'vertical' = allSameRow ? 'horizontal' : 'vertical';

  // Sort tiles by position
  const sortedTiles = [...tiles].sort((a, b) =>
    direction === 'horizontal' ? a.col - b.col : a.row - b.row
  );

  // Check if tiles are contiguous
  for (let i = 1; i < sortedTiles.length; i++) {
    const prev = sortedTiles[i - 1];
    const curr = sortedTiles[i];
    const diff = direction === 'horizontal'
      ? curr.col - prev.col
      : curr.row - prev.row;
    if (diff !== 1) {
      return { tiles: sortedTiles, direction, isMonotonic: false, isAscending: null };
    }
  }

  // Check monotonic property
  const values = sortedTiles.map(t => t.value);
  const { isMonotonic, isAscending } = checkMonotonic(values);

  return { tiles: sortedTiles, direction, isMonotonic, isAscending };
}

// Apply gravity - tiles fall down to fill empty spaces
export function applyGravity(grid: GridState): { grid: GridState; hasFalling: boolean } {
  const newTiles = grid.tiles.map(row => row.map(tile => ({ ...tile, falling: false })));
  let hasFalling = false;

  // Process each column from bottom to top
  for (let c = 0; c < grid.cols; c++) {
    let writeRow = grid.rows - 1; // Start from bottom

    // Collect non-empty tiles from bottom to top
    for (let r = grid.rows - 1; r >= 0; r--) {
      if (newTiles[r][c].value > 0) {
        if (r !== writeRow) {
          // Move tile down
          newTiles[writeRow][c].value = newTiles[r][c].value;
          newTiles[writeRow][c].falling = true;
          newTiles[r][c].value = -1;
          hasFalling = true;
        }
        writeRow--;
      }
    }

    // Fill remaining top with empty
    for (let r = writeRow; r >= 0; r--) {
      newTiles[r][c].value = -1;
    }
  }

  return { grid: { ...grid, tiles: newTiles }, hasFalling };
}

// Clear selected tiles
export function clearTiles(grid: GridState, tilesToClear: Tile[]): GridState {
  const newTiles = grid.tiles.map(row => row.map(tile => ({ ...tile })));

  for (const tile of tilesToClear) {
    newTiles[tile.row][tile.col].value = -1;
    newTiles[tile.row][tile.col].clearing = false;
    newTiles[tile.row][tile.col].selected = false;
  }

  return { ...grid, tiles: newTiles };
}

// Push a new row from the bottom
export function pushNewRow(grid: GridState, numberRange: number): { grid: GridState; gameOver: boolean } {
  const newTiles = grid.tiles.map(row => row.map(tile => ({ ...tile })));

  // Check if top row has any tiles (game over condition)
  const topRowHasTiles = newTiles[0].some(t => t.value > 0);
  if (topRowHasTiles) {
    return { grid, gameOver: true };
  }

  // Shift all rows up
  for (let r = 0; r < grid.rows - 1; r++) {
    for (let c = 0; c < grid.cols; c++) {
      newTiles[r][c].value = newTiles[r + 1][c].value;
    }
  }

  // Add new random row at bottom
  for (let c = 0; c < grid.cols; c++) {
    newTiles[grid.rows - 1][c].value = randomTileValue(numberRange);
  }

  return { grid: { ...grid, tiles: newTiles }, gameOver: false };
}

// Calculate score for a clear
export function calculateClearScore(
  clearLength: number,
  combo: number,
  config: GameConfig
): number {
  if (clearLength < config.minMatchLength) return 0;

  const lengthBonus = (clearLength - config.minMatchLength) * config.lengthBonus;
  const comboMultiplier = Math.ceil(combo / 2);

  return (config.baseScore + lengthBonus) * comboMultiplier;
}

// Find all valid matches on the board (for hint system)
export function findAllMatches(grid: GridState, minLength: number): Tile[][] {
  const matches: Tile[][] = [];

  // Check horizontal matches
  for (let r = 0; r < grid.rows; r++) {
    for (let startC = 0; startC <= grid.cols - minLength; startC++) {
      for (let length = minLength; length <= grid.cols - startC; length++) {
        const tiles = [];
        for (let c = startC; c < startC + length; c++) {
          if (grid.tiles[r][c].value > 0) {
            tiles.push(grid.tiles[r][c]);
          }
        }
        if (tiles.length >= minLength) {
          const { isMonotonic } = validateSelection(tiles);
          if (isMonotonic) {
            matches.push(tiles);
          }
        }
      }
    }
  }

  // Check vertical matches
  for (let c = 0; c < grid.cols; c++) {
    for (let startR = 0; startR <= grid.rows - minLength; startR++) {
      for (let length = minLength; length <= grid.rows - startR; length++) {
        const tiles = [];
        for (let r = startR; r < startR + length; r++) {
          if (grid.tiles[r][c].value > 0) {
            tiles.push(grid.tiles[r][c]);
          }
        }
        if (tiles.length >= minLength) {
          const { isMonotonic } = validateSelection(tiles);
          if (isMonotonic) {
            matches.push(tiles);
          }
        }
      }
    }
  }

  return matches;
}

// Get tile at position
export function getTileAt(grid: GridState, row: number, col: number): Tile | null {
  if (row < 0 || row >= grid.rows || col < 0 || col >= grid.cols) {
    return null;
  }
  return grid.tiles[row][col];
}

// Check if board is in a valid state (no floating tiles)
export function isStable(grid: GridState): boolean {
  for (let c = 0; c < grid.cols; c++) {
    let foundEmpty = false;
    for (let r = 0; r < grid.rows; r++) {
      if (grid.tiles[r][c].value === -1) {
        foundEmpty = true;
      } else if (foundEmpty && grid.tiles[r][c].value > 0) {
        return false; // Tile floating above empty space
      }
    }
  }
  return true;
}
