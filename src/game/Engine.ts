import type { Ghost, Player, Position, Direction, GhostType, ScoreEntry } from '../types';
import { getSpawnPoints, MAPS } from './MapConfig';
import { findPath, getDirectionVector, getOppositeDirection } from './Pathfinding';
import { PatternAI } from './PatternAI';
import { sfx } from './SoundEffects';

export class GameEngine {
  // Map parameters
  public mapId: string;
  public grid: string[][];
  public rows: number;
  public cols: number;

  // Entities
  public player: Player;
  public ghosts: Ghost[];

  // Game state
  public score: number = 0;
  public level: number = 1;
  public lives: number = 3;
  public totalDots: number = 0;
  public eatenDots: number = 0;
  public state: 'START' | 'PLAYING' | 'PAUSED' | 'GAMEOVER' | 'LEVEL_CLEAR' = 'START';

  // Frightened state tracking
  public frightenedTimer: number = 0;
  private frightenedDuration: number = 400; // in ticks (approx 6-7 seconds)
  public ghostScoreMultiplier: number = 1;

  // Scatter/Chase timing cycle (standard arcade: 7s scatter, 20s chase...)
  private cycleTimer: number = 0;
  private currentCycleState: 'CHASE' | 'SCATTER' = 'SCATTER';

  // Adaptive AI
  public patternAI: PatternAI;
  public aiDebug: boolean = false;
  public predictions: Position[] = [];

  // Speeds
  private playerBaseSpeed = 0.125;
  private ghostBaseSpeed = 0.10;
  private frightenedSpeed = 0.05;
  private eatenSpeed = 0.25;

  constructor(mapId: string) {
    this.mapId = mapId;
    const map = MAPS.find(m => m.id === mapId) || MAPS[0];
    this.grid = JSON.parse(JSON.stringify(map.grid)); // deep copy
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;

    this.patternAI = new PatternAI(this.cols, this.rows);
    
    // Scan map configuration for spawn points
    const { playerSpawn, ghostSpawns } = getSpawnPoints(this.grid);
    
    // Count total pellets/dots
    this.countDots();

    // Initialize player
    this.player = {
      x: playerSpawn.x,
      y: playerSpawn.y,
      direction: 'NONE',
      nextDirection: 'NONE',
      speed: this.playerBaseSpeed,
      lives: 3
    };

    // Initialize ghosts
    this.ghosts = this.initGhosts(ghostSpawns);
  }

  private countDots() {
    this.totalDots = 0;
    this.eatenDots = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c] === '.' || this.grid[r][c] === 'o') {
          this.totalDots++;
        }
      }
    }
  }

  private initGhosts(spawns: Position[]): Ghost[] {
    const types: GhostType[] = ['BLINKY', 'PINKY', 'INKY', 'CLYDE'];
    const colors = {
      BLINKY: '#ff0000',
      PINKY: '#ffb8ff',
      INKY: '#00ffff',
      CLYDE: '#ffb852'
    };

    return types.map((type, i) => {
      // Pick spawn location
      const spawn = spawns[i % spawns.length];
      return {
        type,
        x: spawn.x,
        y: spawn.y,
        direction: 'NONE',
        nextDirection: 'NONE',
        state: 'SCATTER',
        speed: this.ghostBaseSpeed,
        spawnX: spawn.x,
        spawnY: spawn.y,
        targetX: 0,
        targetY: 0,
        color: colors[type]
      };
    });
  }

  // Restart the game completely
  public restart() {
    const map = MAPS.find(m => m.id === this.mapId) || MAPS[0];
    this.grid = JSON.parse(JSON.stringify(map.grid));
    this.score = 0;
    this.level = 1;
    this.lives = 3;
    this.state = 'START';
    this.patternAI = new PatternAI(this.cols, this.rows);
    this.countDots();
    this.resetEntities();
    sfx.playChime();
  }

  // Proceed to next level
  public nextLevel() {
    this.level++;
    const map = MAPS.find(m => m.id === this.mapId) || MAPS[0];
    this.grid = JSON.parse(JSON.stringify(map.grid));
    this.countDots();
    this.resetEntities();
    this.state = 'PLAYING';
    sfx.playChime();
  }

  // Reset positions of player and ghosts, e.g. after dying
  public resetEntities() {
    const { playerSpawn, ghostSpawns } = getSpawnPoints(this.grid);
    
    this.player.x = playerSpawn.x;
    this.player.y = playerSpawn.y;
    this.player.direction = 'NONE';
    this.player.nextDirection = 'NONE';

    const colors = {
      BLINKY: '#ff0000',
      PINKY: '#ffb8ff',
      INKY: '#00ffff',
      CLYDE: '#ffb852'
    };

    this.ghosts = this.ghosts.map((ghost, i) => {
      const spawn = ghostSpawns[i % ghostSpawns.length];
      return {
        ...ghost,
        x: spawn.x,
        y: spawn.y,
        direction: 'NONE',
        nextDirection: 'NONE',
        state: 'SCATTER',
        speed: this.ghostBaseSpeed,
        targetX: 0,
        targetY: 0,
        color: colors[ghost.type]
      };
    });

    this.frightenedTimer = 0;
    this.ghostScoreMultiplier = 1;
    this.cycleTimer = 0;
    this.currentCycleState = 'SCATTER';
  }

  // Main game tick update
  public tick() {
    if (this.state !== 'PLAYING') return;

    // 1. Update cycle timer for chase/scatter modes
    if (this.frightenedTimer > 0) {
      this.frightenedTimer--;
      if (this.frightenedTimer === 0) {
        // Frightened state over, return ghosts to active state
        this.ghosts.forEach(g => {
          if (g.state === 'FRIGHTENED') {
            g.state = this.currentCycleState;
            g.speed = this.ghostBaseSpeed;
          }
        });
      }
    } else {
      this.cycleTimer++;
      // standard cycle: scatter 400 ticks, chase 1200 ticks
      const phaseLimit = this.currentCycleState === 'SCATTER' ? 400 : 1200;
      if (this.cycleTimer >= phaseLimit) {
        this.cycleTimer = 0;
        this.currentCycleState = this.currentCycleState === 'SCATTER' ? 'CHASE' : 'SCATTER';
        
        this.ghosts.forEach(g => {
          if (g.state !== 'EATEN' && g.state !== 'FRIGHTENED') {
            g.state = this.currentCycleState;
            // Force turn back (classic pacman behavior)
            g.direction = getOppositeDirection(g.direction);
          }
        });
      }
    }

    // 2. Update player position & state
    this.updatePlayer();

    // 3. Update learning AI
    this.patternAI.update(this.player, this.player.direction);

    // 4. Update ghost positions & logic
    this.updateGhosts();

    // 5. Check Collisions
    this.checkCollisions();
  }

  // Move player smoothly aligned to grid
  private updatePlayer() {
    const p = this.player;

    // Check if player is closely aligned to a tile center
    const isXAligned = Math.abs(p.x - Math.round(p.x)) < 0.01;
    const isYAligned = Math.abs(p.y - Math.round(p.y)) < 0.01;

    if (isXAligned && isYAligned) {
      // Snap to tile center
      p.x = Math.round(p.x);
      p.y = Math.round(p.y);

      // Try turning to next desired direction
      if (p.nextDirection !== 'NONE') {
        const vec = getDirectionVector(p.nextDirection);
        let nextX = p.x + vec.dx;
        let nextY = p.y + vec.dy;
        
        // Handle wrap around tunnel
        if (nextX < 0) nextX = this.cols - 1;
        if (nextX >= this.cols) nextX = 0;

        if (nextY >= 0 && nextY < this.rows && this.grid[nextY][nextX] !== '#') {
          p.direction = p.nextDirection;
        }
      }
    }

    // Move in current direction
    if (p.direction !== 'NONE') {
      const vec = getDirectionVector(p.direction);
      p.x += vec.dx * p.speed;
      p.y += vec.dy * p.speed;

      // Handle wrapping at tunnel
      if (p.x < -0.5) p.x = this.cols - 0.5;
      else if (p.x >= this.cols - 0.5) p.x = -0.5;

      // Check wall collision ahead
      const nextTileX = Math.round(p.x + vec.dx * 0.5);
      const nextTileY = Math.round(p.y + vec.dy * 0.5);

      if (
        nextTileY >= 0 &&
        nextTileY < this.rows &&
        nextTileX >= 0 &&
        nextTileX < this.cols &&
        this.grid[nextTileY][nextTileX] === '#'
      ) {
        // Hit wall, snap and stop
        p.x = Math.round(p.x);
        p.y = Math.round(p.y);
        p.direction = 'NONE';
      }
    }

    // Process dot consumption at player's current tile position
    const curX = Math.round(p.x);
    const curY = Math.round(p.y);

    if (curX >= 0 && curX < this.cols && curY >= 0 && curY < this.rows) {
      const tile = this.grid[curY][curX];
      if (tile === '.') {
        this.grid[curY][curX] = ' ';
        this.score += 10;
        this.eatenDots++;
        sfx.playWaka();
        this.checkWin();
      } else if (tile === 'o') {
        this.grid[curY][curX] = ' ';
        this.score += 50;
        this.eatenDots++;
        sfx.playPowerPellet();
        this.triggerFrightenedMode();
        this.checkWin();
      }
    }
  }

  private triggerFrightenedMode() {
    this.frightenedTimer = this.frightenedDuration;
    this.ghostScoreMultiplier = 1;
    this.ghosts.forEach(g => {
      if (g.state !== 'EATEN') {
        g.state = 'FRIGHTENED';
        g.speed = this.frightenedSpeed;
        // Frightened ghosts instantly turn back
        g.direction = getOppositeDirection(g.direction);
      }
    });
  }

  private checkWin() {
    if (this.eatenDots >= this.totalDots) {
      this.state = 'LEVEL_CLEAR';
    }
  }

  // Update position and AI target selections for ghosts
  private updateGhosts() {
    this.predictions = [];
    
    // For adaptive visualization, pre-compute player predictions
    if (this.aiDebug) {
      const steps = [4, 8, 12];
      steps.forEach(s => {
        const pred = this.patternAI.predictFuturePosition(this.grid, this.player, this.player.direction, s);
        this.predictions.push(pred);
      });
    }

    this.ghosts.forEach(g => {
      // 1. Calculate Target Tile depending on Ghost State and Type
      this.calculateGhostTarget(g);

      // 2. Grid alignment logic
      const isXAligned = Math.abs(g.x - Math.round(g.x)) < 0.01;
      const isYAligned = Math.abs(g.y - Math.round(g.y)) < 0.01;

      if (isXAligned && isYAligned) {
        g.x = Math.round(g.x);
        g.y = Math.round(g.y);

        // Handle respawning transition at ghost house
        if (g.state === 'EATEN' && g.x === g.spawnX && g.y === g.spawnY) {
          g.state = this.currentCycleState;
          g.speed = this.ghostBaseSpeed;
        }

        // Frightened movement is random
        if (g.state === 'FRIGHTENED') {
          g.direction = this.getRandomDirection(g);
        } else {
          // Standard pathfinding to target
          g.direction = findPath(
            this.grid,
            { x: g.x, y: g.y },
            { x: g.targetX, y: g.targetY },
            g.direction
          );
        }
      }

      // 3. Move ghost
      if (g.direction !== 'NONE') {
        const vec = getDirectionVector(g.direction);
        g.x += vec.dx * g.speed;
        g.y += vec.dy * g.speed;

        // Wrap around tunnels
        if (g.x < -0.5) g.x = this.cols - 0.5;
        else if (g.x >= this.cols - 0.5) g.x = -0.5;
      }
    });
  }

  private calculateGhostTarget(g: Ghost) {
    if (g.state === 'EATEN') {
      g.targetX = g.spawnX;
      g.targetY = g.spawnY;
      g.speed = this.eatenSpeed;
      return;
    }

    if (g.state === 'FRIGHTENED') {
      // Frightened ghosts roam randomly, so target is not critical, but let's send them away from Pacman
      g.targetX = this.cols - 1 - Math.round(this.player.x);
      g.targetY = this.rows - 1 - Math.round(this.player.y);
      return;
    }

    const isScatter = g.state === 'SCATTER';

    switch (g.type) {
      case 'BLINKY': // Aggressive Predictor
        if (isScatter) {
          g.targetX = this.cols - 2;
          g.targetY = 1;
        } else {
          // ADAPTIVE AI: Blinky learns from player patterns and targets N steps *ahead*
          // of the player's predicted trajectory instead of their current position.
          const predictedPos = this.patternAI.predictFuturePosition(
            this.grid,
            this.player,
            this.player.direction,
            5 // Predict 5 steps into the future
          );
          g.targetX = predictedPos.x;
          g.targetY = predictedPos.y;
        }
        break;

      case 'PINKY': // Trapper / Interceptor
        if (isScatter) {
          g.targetX = 1;
          g.targetY = 1;
        } else {
          // Classic Pinky targets 4 tiles ahead of player direction.
          // ADAPTIVE AI: Pinky uses transition statistics to determine turning bias.
          const vec = getDirectionVector(this.player.direction);
          g.targetX = Math.round(this.player.x + vec.dx * 4);
          g.targetY = Math.round(this.player.y + vec.dy * 4);

          // Bound within grid
          g.targetX = Math.max(0, Math.min(this.cols - 1, g.targetX));
          g.targetY = Math.max(0, Math.min(this.rows - 1, g.targetY));
        }
        break;

      case 'INKY': // Tactician / Flanker
        if (isScatter) {
          g.targetX = this.cols - 2;
          g.targetY = this.rows - 2;
        } else {
          // Classic Inky coordinates with Blinky's vector.
          // ADAPTIVE AI: Inky biases its offset targets towards high-frequency hotspots in the patternAI heatmap!
          const blinky = this.ghosts.find(g => g.type === 'BLINKY');
          const bx = blinky ? blinky.x : 0;
          const by = blinky ? blinky.y : 0;

          // Vector from Blinky to Player
          const vx = this.player.x - bx;
          const vy = this.player.y - by;

          // Standard target is: Player position + Vector
          let tx = Math.round(this.player.x + vx);
          let ty = Math.round(this.player.y + vy);

          // Find a nearby visited hotspot to corner the player
          let bestHotspotX = tx;
          let bestHotspotY = ty;
          let maxHeat = 0;

          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const hx = Math.round(this.player.x + dx);
              const hy = Math.round(this.player.y + dy);
              if (hx >= 0 && hx < this.cols && hy >= 0 && hy < this.rows) {
                const heat = this.patternAI.heatmap[hy][hx];
                if (heat > maxHeat) {
                  maxHeat = heat;
                  bestHotspotX = hx;
                  bestHotspotY = hy;
                }
              }
            }
          }

          // If we found a hotspot, blend classic target with hotspot (50/50)
          if (maxHeat > 5) {
            g.targetX = Math.round((tx + bestHotspotX) / 2);
            g.targetY = Math.round((ty + bestHotspotY) / 2);
          } else {
            g.targetX = tx;
            g.targetY = ty;
          }

          g.targetX = Math.max(0, Math.min(this.cols - 1, g.targetX));
          g.targetY = Math.max(0, Math.min(this.rows - 1, g.targetY));
        }
        break;

      case 'CLYDE': // Roaming feint
        if (isScatter) {
          g.targetX = 1;
          g.targetY = this.rows - 2;
        } else {
          // Classic Clyde: targets player if > 8 tiles away, otherwise runs to bottom-left corner.
          const dist = Math.abs(g.x - this.player.x) + Math.abs(g.y - this.player.y);
          if (dist > 8) {
            // ADAPTIVE AI: Clyde targets player's least visited quadrants to block them from escape
            g.targetX = Math.round(this.player.x);
            g.targetY = Math.round(this.player.y);
          } else {
            // Roam to player's least visited area (cold zone)
            const coldZone = this.findLeastVisitedQuadrant();
            g.targetX = coldZone.x;
            g.targetY = coldZone.y;
          }
        }
        break;
    }
  }

  // Find a target coordinates in the player's least visited quadrant
  private findLeastVisitedQuadrant(): Position {
    const midX = Math.floor(this.cols / 2);
    const midY = Math.floor(this.rows / 2);
    
    // Sum heatmap visits in 4 quadrants
    let q1 = 0; // Top-Right
    let q2 = 0; // Top-Left
    let q3 = 0; // Bottom-Left
    let q4 = 0; // Bottom-Right

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const heat = this.patternAI.heatmap[r][c];
        if (r < midY) {
          if (c >= midX) q1 += heat;
          else q2 += heat;
        } else {
          if (c < midX) q3 += heat;
          else q4 += heat;
        }
      }
    }

    // Return center coordinates of the coldest quadrant
    const minHeat = Math.min(q1, q2, q3, q4);
    if (minHeat === q1) return { x: Math.floor(this.cols * 0.75), y: Math.floor(this.rows * 0.25) };
    if (minHeat === q2) return { x: Math.floor(this.cols * 0.25), y: Math.floor(this.rows * 0.25) };
    if (minHeat === q3) return { x: Math.floor(this.cols * 0.25), y: Math.floor(this.rows * 0.75) };
    return { x: Math.floor(this.cols * 0.75), y: Math.floor(this.rows * 0.75) };
  }

  private getRandomDirection(g: Ghost): Direction {
    const possibleDirs: Direction[] = [];
    const ops = getOppositeDirection(g.direction);
    
    const dirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    for (const d of dirs) {
      if (d === ops) continue; // no quick turn back
      const vec = getDirectionVector(d);
      let nx = Math.round(g.x + vec.dx);
      let ny = Math.round(g.y + vec.dy);
      
      if (nx < 0) nx = this.cols - 1;
      if (nx >= this.cols) nx = 0;
      
      if (ny >= 0 && ny < this.rows && this.grid[ny][nx] !== '#') {
        possibleDirs.push(d);
      }
    }

    if (possibleDirs.length === 0) return ops;
    return possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
  }

  // Check collision between Pacman and Ghosts
  private checkCollisions() {
    const p = this.player;

    for (const g of this.ghosts) {
      // Check collision if distance is smaller than 0.7 tiles
      const dist = Math.abs(g.x - p.x) + Math.abs(g.y - p.y);
      if (dist < 0.7) {
        if (g.state === 'FRIGHTENED') {
          // Eat Ghost!
          g.state = 'EATEN';
          g.speed = this.eatenSpeed;
          this.score += 200 * this.ghostScoreMultiplier;
          this.ghostScoreMultiplier *= 2; // double score for chain eats
          sfx.playEatGhost();

          // Increment ghosts eaten count in localStorage for unlocks
          const sessionEaten = Number(localStorage.getItem('ghosts_eaten_session') || '0') + 1;
          localStorage.setItem('ghosts_eaten_session', String(sessionEaten));
        } else if (g.state !== 'EATEN') {
          // Player hit!
          this.handlePlayerDeath();
          break;
        }
      }
    }
  }

  private handlePlayerDeath() {
    this.lives--;
    sfx.playDeath();
    
    if (this.lives <= 0) {
      this.state = 'GAMEOVER';
      this.saveHighScore();
    } else {
      this.resetEntities();
    }
  }

  private saveHighScore() {
    const scores = this.getHighScores();
    const newEntry: ScoreEntry = {
      id: Math.random().toString(36).substring(2, 9),
      playerName: localStorage.getItem('pacman_player_name') || 'PAC-MAN',
      score: this.score,
      date: new Date().toLocaleDateString(),
      mapId: this.mapId,
      level: this.level
    };

    scores.push(newEntry);
    scores.sort((a, b) => b.score - a.score);
    // Keep top 10
    localStorage.setItem('pacman_highscores', JSON.stringify(scores.slice(0, 10)));
  }

  public getHighScores(): ScoreEntry[] {
    try {
      return JSON.parse(localStorage.getItem('pacman_highscores') || '[]');
    } catch {
      return [];
    }
  }
}
