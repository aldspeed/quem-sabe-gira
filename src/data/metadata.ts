import {
  BookId,
  CategoryId,
  CategoryMeta,
  CharacterId,
  Difficulty,
  DifficultyMeta,
} from '../types/game';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'antigo_testamento',
    label: 'Antigo Testamento',
    shortLabel: 'Antigo Test.',
    color: '#D97706',
    darkColor: '#B45309',
    textColor: '#FFFBEB',
  },
  {
    id: 'novo_testamento',
    label: 'Novo Testamento',
    shortLabel: 'Novo Test.',
    color: '#2563EB',
    darkColor: '#1D4ED8',
    textColor: '#EFF6FF',
  },
  {
    id: 'personagens',
    label: 'Personagens',
    shortLabel: 'Personagens',
    color: '#059669',
    darkColor: '#047857',
    textColor: '#ECFDF5',
  },
  {
    id: 'milagres_parabolas',
    label: 'Milagres e Parábolas',
    shortLabel: 'Milagres',
    color: '#DC2626',
    darkColor: '#B91C1C',
    textColor: '#FEF2F2',
  },
  {
    id: 'profecias_sabedoria',
    label: 'Profecias e Sabedoria',
    shortLabel: 'Sabedoria',
    color: '#7C3AED',
    darkColor: '#6D28D9',
    textColor: '#F5F3FF',
  },
  {
    id: 'historia_geografia',
    label: 'História e Geografia',
    shortLabel: 'História',
    color: '#0D9488',
    darkColor: '#0F766E',
    textColor: '#F0FDFA',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export const DIFFICULTIES: DifficultyMeta[] = [
  {
    id: 'facil',
    label: 'Fácil',
    points: 100,
    streakBonus: 25,
    description: 'Histórias clássicas e passagens conhecidas.',
  },
  {
    id: 'medio',
    label: 'Médio',
    points: 200,
    streakBonus: 50,
    description: 'Detalhes de livros, personagens e ensinamentos.',
  },
  {
    id: 'dificil',
    label: 'Difícil',
    points: 350,
    streakBonus: 75,
    description: 'Profecias, nomes, locais e episódios menos citados.',
  },
  {
    id: 'mestre',
    label: 'Mestre',
    points: 500,
    streakBonus: 100,
    description: 'Perguntas profundas para grandes conhecedores.',
  },
];

export const DIFFICULTY_ORDER: Difficulty[] = ['facil', 'medio', 'dificil', 'mestre'];

export const DIFFICULTY_MAP: Record<Difficulty, DifficultyMeta> = DIFFICULTIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<Difficulty, DifficultyMeta>
);

export interface BookMeta {
  name: BookId;
  testament: 'AT' | 'NT';
}

export const OLD_TESTAMENT_BOOKS: BookId[] = [
  'Gênesis',
  'Êxodo',
  'Levítico',
  'Números',
  'Deuteronômio',
  'Josué',
  'Juízes',
  'Rute',
  '1 Samuel',
  '2 Samuel',
  '1 Reis',
  '2 Reis',
  '1 Crônicas',
  '2 Crônicas',
  'Esdras',
  'Neemias',
  'Ester',
  'Jó',
  'Salmos',
  'Provérbios',
  'Eclesiastes',
  'Cânticos',
  'Isaías',
  'Jeremias',
  'Lamentações',
  'Ezequiel',
  'Daniel',
  'Oseias',
  'Joel',
  'Amós',
  'Obadias',
  'Jonas',
  'Miqueias',
  'Naum',
  'Habacuque',
  'Sofonias',
  'Ageu',
  'Zacarias',
  'Malaquias',
];

export const NEW_TESTAMENT_BOOKS: BookId[] = [
  'Mateus',
  'Marcos',
  'Lucas',
  'João',
  'Atos',
  'Romanos',
  '1 Coríntios',
  '2 Coríntios',
  'Gálatas',
  'Efésios',
  'Filipenses',
  'Colossenses',
  '1 Tessalonicenses',
  '2 Tessalonicenses',
  '1 Timóteo',
  '2 Timóteo',
  'Tito',
  'Filemom',
  'Hebreus',
  'Tiago',
  '1 Pedro',
  '2 Pedro',
  '1 João',
  '2 João',
  '3 João',
  'Judas',
  'Apocalipse',
];

export const ALL_BOOKS_META: BookMeta[] = [
  ...OLD_TESTAMENT_BOOKS.map((name) => ({ name, testament: 'AT' as const })),
  ...NEW_TESTAMENT_BOOKS.map((name) => ({ name, testament: 'NT' as const })),
];

export const BOOKS_LIST: BookId[] = [
  ...OLD_TESTAMENT_BOOKS,
  ...NEW_TESTAMENT_BOOKS,
];

export const CHARACTERS_LIST: CharacterId[] = [
  'Jesus',
  'Moisés',
  'Abraão',
  'Davi',
  'Paulo',
  'Pedro',
  'Daniel',
  'Ester',
  'Noé',
  'José',
  'Josué',
  'Salomão',
  'Elias',
  'Eliseu',
  'Rute',
  'João',
  'Samuel',
  'Isaías',
];

export const PLAYER_COLORS: string[] = [
  '#D97706', // Âmbar
  '#2563EB', // Azul
  '#059669', // Esmeralda
  '#DC2626', // Rubi
  '#7C3AED', // Violeta
  '#0D9488', // Turquesa
];

export const QUESTIONS_PER_PHASE_PER_PLAYER = 5;

export function getDifficultyForPhase(
  startingDifficulty: Difficulty,
  phase: number
): Difficulty {
  const startIndex = DIFFICULTY_ORDER.indexOf(startingDifficulty);
  const targetIndex = Math.min(DIFFICULTY_ORDER.length - 1, startIndex + (phase - 1));
  return DIFFICULTY_ORDER[targetIndex];
}
