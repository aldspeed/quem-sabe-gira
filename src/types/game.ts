export type CategoryId =
  | 'antigo_testamento'
  | 'novo_testamento'
  | 'personagens'
  | 'milagres_parabolas'
  | 'profecias_sabedoria'
  | 'historia_geografia';

export type Difficulty = 'facil' | 'medio' | 'dificil' | 'mestre';

export type SelectionMode = 'categories' | 'book' | 'character';

export type BookId = string;

export type CharacterId = string;

export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PHASE_SUMMARY'
  | 'PODIUM';

export type TurnStage = 'SPIN' | 'QUESTION' | 'FEEDBACK';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  textColor: string;
}

export interface DifficultyMeta {
  id: Difficulty;
  label: string;
  points: number;
  streakBonus: number;
  description: string;
}

export type SpecialSliceType =
  | 'normal'
  | 'half_points'
  | 'double_points'
  | 'challenge'
  | 'hard_question'
  | 'complete'
  | 'reference'
  | 'true_false'
  | 'speak_verse';

export interface BibleQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  category: CategoryId;
  difficulty: Difficulty;
  book: BookId | string;
  characters?: CharacterId[];
  reference: string;
  explanation: string;
  kind?: SpecialSliceType;
  isOralChallenge?: boolean;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  score: number;
  correct: number;
  wrong: number;
  phaseAnswered: number;
  streak: number;
  bestStreak: number;
}

export interface GameSettings {
  wallpaperId: string;
  startingDifficulty: Difficulty;
  selectionMode: SelectionMode;
  selectedCategories: CategoryId[];
  selectedBook: BookId;
  selectedCharacter: CharacterId;
  timerEnabled: boolean;
  timerSeconds: number;
  allowPassToNext: boolean;
  soundEnabled: boolean;
  players: Array<{ id: string; name: string; color: string }>;
}

export interface WallpaperOption {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  cssBackground: string;
  isLight: boolean;
  scrimClass: string;
  cardClass: string;
  subtleCardClass: string;
  textClass: string;
  mutedTextClass: string;
  borderClass: string;
}

export interface WheelSlice {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  categoryId: CategoryId;
  specialType: SpecialSliceType;
}

export interface LastMatchSummary {
  date: string;
  modeLabel: string;
  phasesPlayed: number;
  players: Array<{
    name: string;
    color: string;
    score: number;
    correct: number;
    wrong: number;
  }>;
}
