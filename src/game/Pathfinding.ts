import type { Position, Direction } from '../types';

export interface PathNode {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
  parent: PathNode | null;
}

const DIRECTIONS: { dir: Direction; dx: number; dy: number }[] = [
  { dir: 'UP', dx: 0, dy: -1 },
  { dir: 'DOWN', dx: 0, dy: 1 },
  { dir: 'LEFT', dx: -1, dy: 0 },
  { dir: 'RIGHT', dx: 1, dy: 0 }
];

export function getOppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case 'UP': return 'DOWN';
    case 'DOWN': return 'UP';
    case 'LEFT': return 'RIGHT';
    case 'RIGHT': return 'LEFT';
    default: return 'NONE';
  }
}

export function getDirectionVector(dir: Direction): { dx: number; dy: number } {
  const match = DIRECTIONS.find(d => d.dir === dir);
  return match ? { dx: match.dx, dy: match.dy } : { dx: 0, dy: 0 };
}

export function getDirectionFromVector(dx: number, dy: number): Direction {
  const match = DIRECTIONS.find(d => d.dx === dx && d.dy === dy);
  return match ? match.dir : 'NONE';
}

// Custom A* pathfinder that respects Pac-man tile navigation rules
export function findPath(
  grid: string[][],
  start: Position,
  target: Position,
  currentDir: Direction,
  allowBackward: boolean = false
): Direction {
  const rows = grid.length;
  const cols = grid[0].length;

  const startX = Math.round(start.x);
  const startY = Math.round(start.y);
  const targetX = Math.round(target.x);
  const targetY = Math.round(target.y);

  // If start is same as target, we don't need to move
  if (startX === targetX && startY === targetY) {
    return 'NONE';
  }

  // Get available directions from start tile
  const possibleNextDirs: { dir: Direction; x: number; y: number; dist: number }[] = [];
  const oppositeDir = getOppositeDirection(currentDir);

  for (const d of DIRECTIONS) {
    // If not allowing backward movement, skip the opposite direction
    if (!allowBackward && currentDir !== 'NONE' && d.dir === oppositeDir) {
      continue;
    }

    let nextX = startX + d.dx;
    let nextY = startY + d.dy;

    // Handle tunnel wrap arounds
    if (nextX < 0) nextX = cols - 1;
    if (nextX >= cols) nextX = 0;

    // Check if cell is walk-able
    if (nextY >= 0 && nextY < rows) {
      const tile = grid[nextY][nextX];
      if (tile !== '#') {
        // Calculate distance to target (straight line distance / Manhattan)
        const dist = Math.abs(nextX - targetX) + Math.abs(nextY - targetY);
        possibleNextDirs.push({ dir: d.dir, x: nextX, y: nextY, dist });
      }
    }
  }

  if (possibleNextDirs.length === 0) {
    // Fallback to allowing backward moves if stuck
    if (!allowBackward) {
      return findPath(grid, start, target, currentDir, true);
    }
    return 'NONE';
  }

  // Sort possible directions by shortest distance to target
  // Classic Pacman Ghost AI chooses the direction that brings it closest to the target in straight-line distance
  possibleNextDirs.sort((a, b) => a.dist - b.dist);

  return possibleNextDirs[0].dir;
}
