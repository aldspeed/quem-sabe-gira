import {
  BibleQuestion,
  CategoryId,
  Difficulty,
  GameSettings,
  SpecialSliceType,
  WheelSlice,
} from '../types/game';
import { CATEGORIES, CATEGORY_MAP, DIFFICULTY_ORDER } from './metadata';
import { ALL_BOOKS_EXTRA_QUESTIONS } from './questionsAllBooks';
import { NEW_TESTAMENT_QUESTIONS } from './questionsNewTestament';
import { OLD_TESTAMENT_QUESTIONS } from './questionsOldTestament';
import {
  getAllGeneratedQuestions,
  getBookGeneratedMap,
  getCharacterGeneratedMap,
} from './questionGenerator';

const HAND_CURATED_QUESTIONS: BibleQuestion[] = [
  ...OLD_TESTAMENT_QUESTIONS,
  ...NEW_TESTAMENT_QUESTIONS,
  ...ALL_BOOKS_EXTRA_QUESTIONS,
];

export const ALL_QUESTIONS: BibleQuestion[] = [
  ...HAND_CURATED_QUESTIONS,
  ...getAllGeneratedQuestions(),
];

export const BOOK_WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'bk-half',
    label: 'Vale a Metade',
    shortLabel: 'Vale a Metade',
    color: '#64748B',
    darkColor: '#475569',
    categoryId: 'antigo_testamento',
    specialType: 'half_points',
  },
  {
    id: 'bk-double',
    label: 'Vale o Dobro',
    shortLabel: 'Vale o Dobro',
    color: '#D97706',
    darkColor: '#B45309',
    categoryId: 'novo_testamento',
    specialType: 'double_points',
  },
  {
    id: 'bk-challenge',
    label: 'Desafio',
    shortLabel: 'Desafio',
    color: '#7C3AED',
    darkColor: '#6D28D9',
    categoryId: 'profecias_sabedoria',
    specialType: 'challenge',
  },
  {
    id: 'bk-hard',
    label: 'Pergunta Difícil',
    shortLabel: 'Pergunta Difícil',
    color: '#DC2626',
    darkColor: '#B91C1C',
    categoryId: 'milagres_parabolas',
    specialType: 'hard_question',
  },
  {
    id: 'bk-complete',
    label: 'Complete',
    shortLabel: 'Complete',
    color: '#2563EB',
    darkColor: '#1D4ED8',
    categoryId: 'novo_testamento',
    specialType: 'complete',
  },
  {
    id: 'bk-tf',
    label: 'Verdade ou Mentira',
    shortLabel: 'Verdade ou Mentira',
    color: '#059669',
    darkColor: '#047857',
    categoryId: 'personagens',
    specialType: 'true_false',
  },
  {
    id: 'bk-verse',
    label: 'Fale um Versículo',
    shortLabel: 'Versículo',
    color: '#EA580C',
    darkColor: '#C2410C',
    categoryId: 'profecias_sabedoria',
    specialType: 'speak_verse',
  },
];

export const CHARACTER_WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'ch-half',
    label: 'Vale a Metade',
    shortLabel: 'Vale a Metade',
    color: '#64748B',
    darkColor: '#475569',
    categoryId: 'antigo_testamento',
    specialType: 'half_points',
  },
  {
    id: 'ch-double',
    label: 'Vale o Dobro',
    shortLabel: 'Vale o Dobro',
    color: '#D97706',
    darkColor: '#B45309',
    categoryId: 'novo_testamento',
    specialType: 'double_points',
  },
  {
    id: 'ch-challenge',
    label: 'Desafio',
    shortLabel: 'Desafio',
    color: '#7C3AED',
    darkColor: '#6D28D9',
    categoryId: 'profecias_sabedoria',
    specialType: 'challenge',
  },
  {
    id: 'ch-hard',
    label: 'Pergunta Difícil',
    shortLabel: 'Pergunta Difícil',
    color: '#DC2626',
    darkColor: '#B91C1C',
    categoryId: 'milagres_parabolas',
    specialType: 'hard_question',
  },
  {
    id: 'ch-complete',
    label: 'Complete',
    shortLabel: 'Complete',
    color: '#2563EB',
    darkColor: '#1D4ED8',
    categoryId: 'novo_testamento',
    specialType: 'complete',
  },
  {
    id: 'ch-tf',
    label: 'Verdade ou Mentira',
    shortLabel: 'Verdade ou Mentira',
    color: '#059669',
    darkColor: '#047857',
    categoryId: 'personagens',
    specialType: 'true_false',
  },
];

export function getBookFullPool(bookName: string): BibleQuestion[] {
  const curated = HAND_CURATED_QUESTIONS.filter((q) => q.book === bookName);
  const generated = getBookGeneratedMap()[bookName] ?? [];
  return [...curated, ...generated];
}

export function getCharacterFullPool(charName: string): BibleQuestion[] {
  const curated = HAND_CURATED_QUESTIONS.filter((q) =>
    q.characters?.includes(charName)
  );
  const generated = getCharacterGeneratedMap()[charName] ?? [];
  return [...curated, ...generated];
}

export function getQuestionsPool(
  settings: Pick<
    GameSettings,
    'selectionMode' | 'selectedCategories' | 'selectedBook' | 'selectedCharacter'
  >
): BibleQuestion[] {
  if (settings.selectionMode === 'book') {
    return getBookFullPool(settings.selectedBook);
  }
  if (settings.selectionMode === 'character') {
    return getCharacterFullPool(settings.selectedCharacter);
  }
  const active =
    settings.selectedCategories.length > 0
      ? settings.selectedCategories
      : CATEGORIES.map((c) => c.id);
  return ALL_QUESTIONS.filter(
    (q) => !q.isOralChallenge && active.includes(q.category)
  );
}

export function buildWheelSlices(
  settings: Pick<
    GameSettings,
    'selectionMode' | 'selectedCategories' | 'selectedBook' | 'selectedCharacter'
  >
): WheelSlice[] {
  if (settings.selectionMode === 'book') {
    return BOOK_WHEEL_SLICES;
  }
  if (settings.selectionMode === 'character') {
    return CHARACTER_WHEEL_SLICES;
  }

  const catIds =
    settings.selectedCategories.length > 0
      ? settings.selectedCategories
      : CATEGORIES.map((c) => c.id);

  let expanded: CategoryId[] = [];
  if (catIds.length === 1) {
    expanded = [catIds[0], catIds[0], catIds[0], catIds[0], catIds[0], catIds[0]];
  } else if (catIds.length === 2) {
    expanded = [catIds[0], catIds[1], catIds[0], catIds[1], catIds[0], catIds[1]];
  } else if (catIds.length === 3) {
    expanded = [catIds[0], catIds[1], catIds[2], catIds[0], catIds[1], catIds[2]];
  } else {
    expanded = catIds;
  }

  return expanded.map((id, idx) => {
    const meta = CATEGORY_MAP[id];
    return {
      id: `${id}-${idx}`,
      categoryId: id,
      label: meta.label,
      shortLabel: meta.shortLabel,
      color: meta.color,
      darkColor: meta.darkColor,
      specialType: 'normal',
    };
  });
}

export function pickNextQuestion(
  pool: BibleQuestion[],
  targetCategory: CategoryId,
  targetDifficulty: Difficulty,
  usedIds: Set<string>,
  specialType: SpecialSliceType = 'normal'
): BibleQuestion | null {
  if (pool.length === 0) return null;

  const targetDiffIdx = DIFFICULTY_ORDER.indexOf(targetDifficulty);
  const pickClosest = (items: BibleQuestion[], diffOverride?: Difficulty) => {
    if (items.length === 0) return null;
    const goalIdx =
      diffOverride !== undefined
        ? DIFFICULTY_ORDER.indexOf(diffOverride)
        : targetDiffIdx;
    const sorted = [...items].sort((a, b) => {
      const da = Math.abs(DIFFICULTY_ORDER.indexOf(a.difficulty) - goalIdx);
      const db = Math.abs(DIFFICULTY_ORDER.indexOf(b.difficulty) - goalIdx);
      if (da !== db) return da - db;
      return Math.random() - 0.5;
    });
    const bestDist = Math.abs(
      DIFFICULTY_ORDER.indexOf(sorted[0].difficulty) - goalIdx
    );
    const closest = sorted.filter(
      (q) =>
        Math.abs(DIFFICULTY_ORDER.indexOf(q.difficulty) - goalIdx) === bestDist
    );
    return closest[Math.floor(Math.random() * closest.length)];
  };

  if (
    specialType === 'complete' ||
    specialType === 'reference' ||
    specialType === 'true_false' ||
    specialType === 'challenge' ||
    specialType === 'speak_verse'
  ) {
    const unusedExact = pool.filter(
      (q) => !usedIds.has(q.id) && q.kind === specialType
    );
    if (unusedExact.length > 0) return pickClosest(unusedExact);
    const anyExact = pool.filter((q) => q.kind === specialType);
    if (anyExact.length > 0) return pickClosest(anyExact);
  }

  if (specialType === 'hard_question') {
    const unusedHard = pool.filter(
      (q) =>
        !usedIds.has(q.id) &&
        !q.isOralChallenge &&
        (q.kind === 'hard_question' ||
          q.difficulty === 'dificil' ||
          q.difficulty === 'mestre')
    );
    if (unusedHard.length > 0) return pickClosest(unusedHard, 'dificil');
    const anyHard = pool.filter(
      (q) =>
        !q.isOralChallenge &&
        (q.kind === 'hard_question' ||
          q.difficulty === 'dificil' ||
          q.difficulty === 'mestre')
    );
    if (anyHard.length > 0) return pickClosest(anyHard, 'mestre');
  }

  if (specialType === 'half_points' || specialType === 'double_points') {
    const unusedRegular = pool.filter(
      (q) => !usedIds.has(q.id) && !q.isOralChallenge
    );
    if (unusedRegular.length > 0) return pickClosest(unusedRegular);
    const anyRegular = pool.filter((q) => !q.isOralChallenge);
    if (anyRegular.length > 0) return pickClosest(anyRegular);
  }

  const p1 = pool.filter(
    (q) =>
      !usedIds.has(q.id) &&
      !q.isOralChallenge &&
      q.category === targetCategory &&
      q.difficulty === targetDifficulty
  );
  if (p1.length > 0) return p1[Math.floor(Math.random() * p1.length)];

  const p2 = pool.filter(
    (q) => !usedIds.has(q.id) && !q.isOralChallenge && q.category === targetCategory
  );
  if (p2.length > 0) return pickClosest(p2);

  const p3 = pool.filter((q) => !usedIds.has(q.id) && !q.isOralChallenge);
  if (p3.length > 0) return pickClosest(p3);

  return pool[Math.floor(Math.random() * pool.length)];
}

export function countQuestionsByBook(book: string): number {
  return getBookFullPool(book).length;
}

export function countQuestionsByCharacter(character: string): number {
  return getCharacterFullPool(character).length;
}

export function countQuestionsByCategory(categoryId: CategoryId): number {
  return ALL_QUESTIONS.filter(
    (q) => !q.isOralChallenge && q.category === categoryId
  ).length;
}
