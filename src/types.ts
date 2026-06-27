export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export interface Position {
  x: number; // grid x
  y: number; // grid y
}

export type GhostType = 'BLINKY' | 'PINKY' | 'INKY' | 'CLYDE';
export type GhostState = 'CHASE' | 'SCATTER' | 'FRIGHTENED' | 'EATEN';

export interface Ghost {
  type: GhostType;
  x: number;
  y: number;
  direction: Direction;
  nextDirection: Direction;
  state: GhostState;
  speed: number;
  spawnX: number;
  spawnY: number;
  targetX: number;
  targetY: number;
  color: string;
}

export interface Player {
  x: number;
  y: number;
  direction: Direction;
  nextDirection: Direction;
  speed: number;
  lives: number;
}

export interface MapData {
  id: string;
  name: string;
  grid: string[][];
  description: string;
  themeColor: string;
  wallGlowColor: string;
}

export interface ScoreEntry {
  id: string;
  playerName: string;
  score: number;
  date: string;
  mapId: string;
  level: number;
}

export interface Skin {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  unlockRequirement: string;
  color: string;
  eyeColor: string;
  glowColor: string;
}

export interface AIStats {
  heatmap: number[][]; // Grid size dimensions of visited tile count
  recentMoves: Direction[];
  predictions: Position[];
  directionTransitionCounts: Record<Direction, Record<Direction, number>>;
  patternCertainty: number;
  preferredTurning: 'CLOCKWISE' | 'COUNTER_CLOCKWISE' | 'NONE';
}
