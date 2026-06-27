import type { Position, Direction, AIStats } from '../types';

export class PatternAI {
  private gridWidth: number;
  private gridHeight: number;
  
  // Heatmap tracking
  public heatmap: number[][];
  
  // Markov-style direction transition matrix: Direction -> Direction -> count
  public directionTransitionCounts: Record<Direction, Record<Direction, number>>;
  private lastDirection: Direction = 'NONE';
  private recentMoves: Direction[] = [];
  
  constructor(width: number, height: number) {
    this.gridWidth = width;
    this.gridHeight = height;
    
    // Initialize heatmap with zeros
    this.heatmap = Array(height).fill(0).map(() => Array(width).fill(0));
    
    // Initialize transition counts
    const dirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'NONE'];
    this.directionTransitionCounts = {} as any;
    for (const d1 of dirs) {
      this.directionTransitionCounts[d1] = {} as any;
      for (const d2 of dirs) {
        this.directionTransitionCounts[d1][d2] = 0;
      }
    }
  }

  // Update statistics with player's current position and move
  public update(playerPos: Position, currentDir: Direction) {
    const px = Math.round(playerPos.x);
    const py = Math.round(playerPos.y);
    
    // 1. Update Heatmap (cap at 100 for normalization / styling)
    if (px >= 0 && px < this.gridWidth && py >= 0 && py < this.gridHeight) {
      this.heatmap[py][px] = Math.min(this.heatmap[py][px] + 1, 100);
    }
    
    // 2. Update Direction transitions
    if (currentDir !== 'NONE' && currentDir !== this.lastDirection) {
      if (this.lastDirection !== 'NONE') {
        this.directionTransitionCounts[this.lastDirection][currentDir]++;
      }
      this.lastDirection = currentDir;
      
      // Update list of recent moves (keep last 10)
      this.recentMoves.push(currentDir);
      if (this.recentMoves.length > 10) {
        this.recentMoves.shift();
      }
    }
  }

  // Predict where the player will be N steps in the future based on their learning patterns
  public predictFuturePosition(
    grid: string[][],
    startPos: Position,
    currentDir: Direction,
    stepsAhead: number
  ): Position {
    let x = Math.round(startPos.x);
    let y = Math.round(startPos.y);
    let dir = currentDir;
    
    const rows = grid.length;
    const cols = grid[0].length;
    
    for (let i = 0; i < stepsAhead; i++) {
      // 1. Determine next cell in current direction
      let dx = 0;
      let dy = 0;
      if (dir === 'UP') dy = -1;
      else if (dir === 'DOWN') dy = 1;
      else if (dir === 'LEFT') dx = -1;
      else if (dir === 'RIGHT') dx = 1;
      
      let nextX = x + dx;
      let nextY = y + dy;
      
      // Handle wrapping
      if (nextX < 0) nextX = cols - 1;
      if (nextX >= cols) nextX = 0;
      
      // Check if we hit a wall or intersection
      const isWall = nextY < 0 || nextY >= rows || grid[nextY][nextX] === '#';
      const isIntersection = this.isIntersection(grid, x, y);
      
      if (isWall || isIntersection) {
        // Find best direction based on historical transition probabilities
        dir = this.getPredictedDirection(grid, { x, y }, dir);
        
        // Recompute movement vector
        dx = 0;
        dy = 0;
        if (dir === 'UP') dy = -1;
        else if (dir === 'DOWN') dy = 1;
        else if (dir === 'LEFT') dx = -1;
        else if (dir === 'RIGHT') dx = 1;
        
        nextX = x + dx;
        nextY = y + dy;
        if (nextX < 0) nextX = cols - 1;
        if (nextX >= cols) nextX = 0;
      }
      
      // If we are stuck (surrounded by walls), stop predicting
      if (nextY >= 0 && nextY < rows && grid[nextY][nextX] === '#') {
        break;
      }
      
      x = nextX;
      y = nextY;
    }
    
    return { x, y };
  }

  // Helper: check if a tile is an intersection (more than 2 walkable neighboring paths)
  private isIntersection(grid: string[][], x: number, y: number): boolean {
    let walkableCount = 0;
    const rows = grid.length;
    const cols = grid[0].length;
    
    const directions = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 }
    ];
    
    for (const d of directions) {
      let nx = x + d.dx;
      let ny = y + d.dy;
      if (nx < 0) nx = cols - 1;
      if (nx >= cols) nx = 0;
      
      if (ny >= 0 && ny < rows && grid[ny][nx] !== '#') {
        walkableCount++;
      }
    }
    
    return walkableCount > 2;
  }

  // Predict the direction the player will choose when exiting a cell in a given direction
  private getPredictedDirection(grid: string[][], pos: Position, incomingDir: Direction): Direction {
    const rows = grid.length;
    const cols = grid[0].length;
    
    const possibleDirs: Direction[] = [];
    const opposites: Record<Direction, Direction> = {
      'UP': 'DOWN', 'DOWN': 'UP', 'LEFT': 'RIGHT', 'RIGHT': 'LEFT', 'NONE': 'NONE'
    };
    
    // Look at the 4 directions
    const directions: { dir: Direction; dx: number; dy: number }[] = [
      { dir: 'UP', dx: 0, dy: -1 },
      { dir: 'DOWN', dx: 0, dy: 1 },
      { dir: 'LEFT', dx: -1, dy: 0 },
      { dir: 'RIGHT', dx: 1, dy: 0 }
    ];
    
    for (const d of directions) {
      // Typically, players do not reverse direction immediately unless necessary
      if (incomingDir !== 'NONE' && d.dir === opposites[incomingDir]) {
        continue;
      }
      
      let nx = pos.x + d.dx;
      let ny = pos.y + d.dy;
      if (nx < 0) nx = cols - 1;
      if (nx >= cols) nx = 0;
      
      if (ny >= 0 && ny < rows && grid[ny][nx] !== '#') {
        possibleDirs.push(d.dir);
      }
    }
    
    if (possibleDirs.length === 0) {
      // If we must turn around, allow it
      if (incomingDir !== 'NONE') {
        return opposites[incomingDir];
      }
      return 'NONE';
    }
    
    // Choose direction based on learned stats
    const transitions = this.directionTransitionCounts[incomingDir] || {};
    let totalScore = 0;
    const scores = possibleDirs.map(dir => {
      // Score represents transition counts + small baseline
      const count = transitions[dir] || 0;
      const baseline = 1; // prevents 0 probability
      const score = count + baseline;
      totalScore += score;
      return { dir, score };
    });
    
    // Weighted selection (predict most likely path based on counts)
    let roll = Math.random() * totalScore;
    for (const s of scores) {
      roll -= s.score;
      if (roll <= 0) {
        return s.dir;
      }
    }
    
    return possibleDirs[0];
  }

  // Calculate learning performance metrics
  public getStats(): AIStats {
    const totalTransitions = Object.values(this.directionTransitionCounts).reduce((acc, currentMap) => {
      return acc + Object.values(currentMap).reduce((s, c) => s + c, 0);
    }, 0);

    // Calculate certainty (entropy-like measure of direction choice bias)
    // For simplicity, we check if one direction has significantly higher transitions
    let maxTransitionRatio = 0;
    
    for (const fromDir of ['UP', 'DOWN', 'LEFT', 'RIGHT'] as Direction[]) {
      const counts = this.directionTransitionCounts[fromDir];
      const sum = Object.values(counts).reduce((s, c) => s + c, 0);
      if (sum > 5) {
        for (const toDir of ['UP', 'DOWN', 'LEFT', 'RIGHT'] as Direction[]) {
          const ratio = counts[toDir] / sum;
          if (ratio > maxTransitionRatio) {
            maxTransitionRatio = ratio;
          }
        }
      }
    }

    const patternCertainty = totalTransitions < 10 
      ? Math.min(totalTransitions / 10, 0.2) // Low data baseline
      : Math.min(0.2 + (maxTransitionRatio * 0.8), 0.95);

    // Determine clockwise turning bias
    // Clockwise sequence: UP -> RIGHT -> DOWN -> LEFT -> UP
    let cwTurns = 0;
    let ccwTurns = 0;
    
    const cwPairs = { 'UP': 'RIGHT', 'RIGHT': 'DOWN', 'DOWN': 'LEFT', 'LEFT': 'UP' };
    const ccwPairs = { 'UP': 'LEFT', 'LEFT': 'DOWN', 'DOWN': 'RIGHT', 'RIGHT': 'UP' };
    
    for (let i = 0; i < this.recentMoves.length - 1; i++) {
      const current = this.recentMoves[i];
      const next = this.recentMoves[i+1];
      if ((cwPairs as any)[current] === next) cwTurns++;
      if ((ccwPairs as any)[current] === next) ccwTurns++;
    }

    let turningBias: 'CLOCKWISE' | 'COUNTER_CLOCKWISE' | 'NONE' = 'NONE';
    if (cwTurns > ccwTurns + 1) turningBias = 'CLOCKWISE';
    else if (ccwTurns > cwTurns + 1) turningBias = 'COUNTER_CLOCKWISE';

    return {
      heatmap: this.heatmap,
      recentMoves: [...this.recentMoves],
      predictions: [], // will be populated dynamically by the game loop
      directionTransitionCounts: JSON.parse(JSON.stringify(this.directionTransitionCounts)),
      patternCertainty: Math.round(patternCertainty * 100),
      preferredTurning: turningBias
    };
  }
}
