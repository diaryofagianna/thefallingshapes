export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type PieceColor = 'i' | 'o' | 't' | 's' | 'z' | 'j' | 'l';

export type CellValue = PieceColor | 0;

export type BoardGrid = CellValue[][];

export type RotationState = 0 | 1 | 2 | 3;

export type GameMode = 'marathon' | 'zen';

export type GameStatus = 'title' | 'playing' | 'paused' | 'gameover';

export interface TetrominoDefinition {
  shape: number[][];
  color: PieceColor;
  name: string;
  symbol: string;
}

export interface Piece {
  type: TetrominoType;
  color: PieceColor;
  name: string;
  symbol: string;
  shape: number[][];
  x: number;
  y: number;
  rotation: RotationState;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number;
  startLevel: number;
  ghostEnabled: boolean;
  nextCount: 1 | 3;
  patternOverlay: boolean;
  reduceMotion: boolean;
  autoPauseOnTabSwitch: boolean;
}

export interface GameStats {
  gamesPlayed: number;
  totalLines: number;
  totalPlaySeconds: number;
  bestMarathonScore: number;
  bestZenScore: number;
  bestCombo: number;
}

export interface ScoreEntry {
  score: number;
  lines: number;
  level: number;
  mode: GameMode;
  maxCombo: number;
  date: number;
}

export interface ParticleItem {
  id: number;
  leftPct: number;
  topPct: number;
  color: string;
  tx: number;
  ty: number;
  durationSec: number;
}

export interface ScorePopupItem {
  id: number;
  points: number;
  label?: string;
  isSpecial: boolean;
  leftPct: number;
  topPct: number;
}
