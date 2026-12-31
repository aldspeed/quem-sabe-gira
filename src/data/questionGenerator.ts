import { BibleQuestion, CategoryId, Difficulty } from '../types/game';
import {
  CANONICAL_BOOKS,
  CANONICAL_CHARACTERS,
  CanonicalBookFact,
  CanonicalCharacterFact,
} from './canonicalFacts';

function deterministicPick<T>(arr: T[], seed: number, count: number, exclude: (item: T) => boolean): T[] {
  const candidates = arr.filter((x) => !exclude(x));
  const picked: T[] = [];
  let idx = Math.abs(seed) % Math.max(1, candidates.length);
  const step = 7;
  let guard = 0;
  while (picked.length < count && guard < candidates.length * 4) {
    const candidate = candidates[idx % candidates.length];
    if (candidate !== undefined && !picked.includes(candidate)) {
      picked.push(candidate);
    }
    idx += step;
    guard++;
  }
  return picked;
}

function makeFourOptions(correct: string, distractors: string[], seed: number): {
  options: string[];
  correctIndex: number;
} {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d && d !== correct && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }
  const all = [correct, ...uniqueDistractors];
  const shift = Math.abs(seed) % all.length;
  const rotated = all.map((_, i) => all[(i + shift) % all.length]);
  return {
    options: rotated,
    correctIndex: rotated.indexOf(correct),
  };
}

function hashStr(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const ALL_DIVISIONS = Array.from(new Set(CANONICAL_BOOKS.map((b) => b.division)));
const ALL_AUTHORS = Array.from(new Set(CANONICAL_BOOKS.map((b) => b.author)));

function getChapterDistractors(correct: number, seed: number): string[] {
  const candidates = [
    Math.max(1, correct - 3),
    Math.max(1, correct - 1),
    correct + 2,
    correct + 4,
    correct + 7,
    Math.max(1, correct - 5),
    correct + 10,
  ].filter((n) => n !== correct);
  const unique = Array.from(new Set(candidates)).map((n) =>
    n === 1 ? '1 capítulo' : `${n} capítulos`
  );
  const rotated = unique.slice(seed % Math.max(1, unique.length)).concat(unique);
  return rotated.slice(0, 3);
}

export function buildBookQuestions(book: CanonicalBookFact): BibleQuestion[] {
  const idx = CANONICAL_BOOKS.findIndex((b) => b.name === book.name);
  const baseSeed = hashStr(book.name);
  const catBase: CategoryId =
    book.testament === 'AT' ? 'antigo_testamento' : 'novo_testamento';
  const prevBook = idx > 0 ? CANONICAL_BOOKS[idx - 1] : null;
  const nextBook = idx < CANONICAL_BOOKS.length - 1 ? CANONICAL_BOOKS[idx + 1] : null;

  const otherBooks = (offset: number, n = 3) =>
    deterministicPick(CANONICAL_BOOKS, baseSeed + offset, n, (b) => b.name === book.name);

  const sameTestamentPeers = (offset: number, n = 3) =>
    deterministicPick(
      CANONICAL_BOOKS.filter((b) => b.testament === book.testament),
      baseSeed + offset,
      n,
      (b) => b.name === book.name
    );

  const list: BibleQuestion[] = [];
  const pushQ = (q: Omit<BibleQuestion, 'book'>) => list.push({ ...q, book: book.name });

  // 1. Testamento
  pushQ({
    id: `gen-b-${idx}-01`,
    text: `Em qual Testamento da Bíblia está localizado o livro de ${book.name}?`,
    options: ['Antigo Testamento', 'Novo Testamento', 'Apenas nos Salmos', 'Apócrifos'],
    correctIndex: book.testament === 'AT' ? 0 : 1,
    category: catBase,
    difficulty: 'facil',
    reference: `Livro de ${book.name}`,
    explanation: `${book.name} é um dos ${book.testament === 'AT' ? '39 livros do Antigo Testamento' : '27 livros do Novo Testamento'}.`,
  });

  // 2. Divisão canônica
  {
    const o = makeFourOptions(
      book.division,
      deterministicPick(ALL_DIVISIONS, baseSeed + 2, 3, (d) => d === book.division),
      baseSeed + 2
    );
    pushQ({
      id: `gen-b-${idx}-02`,
      text: `A qual seção (divisão) da Bíblia pertence o livro de ${book.name}?`,
      ...o,
      category: 'historia_geografia',
      difficulty: 'medio',
      reference: `Cânon Bíblico — ${book.name}`,
      explanation: `${book.name} faz parte da divisão "${book.division}".`,
    });
  }

  // 3. Autor tradicional
  {
    const o = makeFourOptions(
      book.author,
      deterministicPick(ALL_AUTHORS, baseSeed + 3, 3, (a) => a === book.author),
      baseSeed + 3
    );
    pushQ({
      id: `gen-b-${idx}-03`,
      text: `A quem é tradicionalmente atribuída a autoria do livro de ${book.name}?`,
      ...o,
      category: 'personagens',
      difficulty: 'medio',
      reference: `Introdução a ${book.name}`,
      explanation: `A tradição bíblica atribui ${book.name} a ${book.author}.`,
    });
  }

  // 4. Número de capítulos
  {
    const correctCh = book.chapters === 1 ? '1 capítulo' : `${book.chapters} capítulos`;
    const o = makeFourOptions(correctCh, getChapterDistractors(book.chapters, baseSeed + 4), baseSeed + 4);
    pushQ({
      id: `gen-b-${idx}-04`,
      text: `Quantos capítulos compõem o livro de ${book.name}?`,
      ...o,
      category: catBase,
      difficulty: 'dificil',
      kind: 'hard_question',
      reference: `${book.name} (1–${book.chapters})`,
      explanation: `O livro de ${book.name} possui exatamente ${correctCh}.`,
    });
  }

  // 5. Posição canônica exata
  {
    const pos = idx + 1;
    const o = makeFourOptions(
      `${pos}º livro`,
      [pos - 2, pos + 1, pos + 3]
        .filter((n) => n >= 1 && n <= 66 && n !== pos)
        .concat([pos === 1 ? 4 : 1, pos === 66 ? 63 : 66])
        .slice(0, 3)
        .map((n) => `${n}º livro`),
      baseSeed + 5
    );
    pushQ({
      id: `gen-b-${idx}-05`,
      text: `Qual é a posição de ${book.name} na ordem canônica dos 66 livros da Bíblia?`,
      ...o,
      category: 'historia_geografia',
      difficulty: 'mestre',
      kind: 'hard_question',
      reference: `Ordem Canônica (${pos}/66)`,
      explanation: `${book.name} ocupa a ${pos}ª posição entre os 66 livros da Bíblia.`,
    });
  }

  // 6. Livro imediatamente anterior
  if (prevBook) {
    const o = makeFourOptions(
      prevBook.name,
      otherBooks(6, 4).filter((b) => b.name !== prevBook.name).slice(0, 3).map((b) => b.name),
      baseSeed + 6
    );
    pushQ({
      id: `gen-b-${idx}-06`,
      text: `Qual livro aparece imediatamente ANTES de ${book.name} na Bíblia?`,
      ...o,
      category: 'historia_geografia',
      difficulty: 'medio',
      reference: `${prevBook.name} → ${book.name}`,
      explanation: `Na ordem tradicional da Bíblia, ${prevBook.name} vem logo antes de ${book.name}.`,
    });
  } else {
    pushQ({
      id: `gen-b-${idx}-06`,
      text: `Qual é a posição especial de ${book.name} no início das Escrituras?`,
      options: ['É o primeiro livro de toda a Bíblia', 'É o segundo livro do Pentateuco', 'Abre os livros poéticos', 'É o último livro do AT'],
      correctIndex: 0,
      category: 'antigo_testamento',
      difficulty: 'facil',
      reference: 'Gênesis 1:1',
      explanation: 'Gênesis abre tanto o Antigo Testamento quanto toda a Bíblia Sagrada.',
    });
  }

  // 7. Livro imediatamente posterior
  if (nextBook) {
    const o = makeFourOptions(
      nextBook.name,
      otherBooks(7, 4).filter((b) => b.name !== nextBook.name).slice(0, 3).map((b) => b.name),
      baseSeed + 7
    );
    pushQ({
      id: `gen-b-${idx}-07`,
      text: `Qual livro vem imediatamente DEPOIS de ${book.name} na Bíblia?`,
      ...o,
      category: 'historia_geografia',
      difficulty: 'medio',
      reference: `${book.name} → ${nextBook.name}`,
      explanation: `Na ordem tradicional da Bíblia, ${nextBook.name} sucede ${book.name}.`,
    });
  } else {
    pushQ({
      id: `gen-b-${idx}-07`,
      text: `Qual papel especial ${book.name} ocupa no encerramento da Bíblia?`,
      options: ['Encerra o Novo Testamento e toda a Bíblia', 'É o primeiro livro dos Evangelhos', 'Abre o Novo Testamento', 'Divide os Profetas Menores'],
      correctIndex: 0,
      category: 'novo_testamento',
      difficulty: 'facil',
      reference: 'Apocalipse 22',
      explanation: 'Apocalipse é o 66º e último livro das Escrituras Sagradas.',
    });
  }

  // 8. Tema principal
  {
    const o = makeFourOptions(
      book.keyTheme,
      otherBooks(8, 3).map((b) => b.keyTheme),
      baseSeed + 8
    );
    pushQ({
      id: `gen-b-${idx}-08`,
      text: `Qual tema central caracteriza a mensagem do livro de ${book.name}?`,
      ...o,
      category: 'profecias_sabedoria',
      difficulty: 'facil',
      reference: `Mensagem de ${book.name}`,
      explanation: `${book.name} destaca principalmente ${book.keyTheme}.`,
    });
  }

  // 9. Personagens principais
  {
    const o = makeFourOptions(
      book.keyPerson,
      otherBooks(9, 3).map((b) => b.keyPerson),
      baseSeed + 9
    );
    pushQ({
      id: `gen-b-${idx}-09`,
      text: `Quais personagens são centrais no livro de ${book.name}?`,
      ...o,
      category: 'personagens',
      difficulty: 'facil',
      reference: `Livro de ${book.name}`,
      explanation: `Entre os destaques humanos de ${book.name} estão ${book.keyPerson}.`,
    });
  }

  // 10. Lugar / cenário
  {
    const o = makeFourOptions(
      book.keyPlace,
      otherBooks(10, 3).map((b) => b.keyPlace),
      baseSeed + 10
    );
    pushQ({
      id: `gen-b-${idx}-10`,
      text: `Qual região ou cenário geográfico está diretamente associado a ${book.name}?`,
      ...o,
      category: 'historia_geografia',
      difficulty: 'medio',
      reference: `Contexto de ${book.name}`,
      explanation: `Os relatos e o contexto de ${book.name} envolvem especialmente ${book.keyPlace}.`,
    });
  }

  // 11. Evento marcante
  {
    const o = makeFourOptions(
      book.keyEvent,
      otherBooks(11, 3).map((b) => b.keyEvent),
      baseSeed + 11
    );
    pushQ({
      id: `gen-b-${idx}-11`,
      text: `Qual acontecimento ou destaque bíblico é registrado em ${book.name}?`,
      ...o,
      category: 'milagres_parabolas',
      difficulty: 'facil',
      reference: `Panorama de ${book.name}`,
      explanation: `Em ${book.name} encontramos ${book.keyEvent}.`,
    });
  }

  // 12–16. COMPLETE (5 perguntas estilo Complete)
  {
    const o1 = makeFourOptions(
      book.verseEnd,
      otherBooks(12, 3).map((b) => b.verseEnd),
      baseSeed + 12
    );
    pushQ({
      id: `gen-b-${idx}-12`,
      text: `Complete o versículo (${book.name} · ${book.verseRef}): "${book.verseStart} ..."`,
      ...o1,
      category: 'profecias_sabedoria',
      difficulty: 'facil',
      kind: 'complete',
      reference: `${book.name} (${book.verseRef})`,
      explanation: `Texto completo: "${book.verseStart} ${book.verseEnd}" (${book.verseRef}).`,
    });

    const o2 = makeFourOptions(
      book.verseStart,
      otherBooks(13, 3).map((b) => b.verseStart),
      baseSeed + 13
    );
    pushQ({
      id: `gen-b-${idx}-13`,
      text: `Complete o início do versículo (${book.name} · ${book.verseRef}): "... ${book.verseEnd}"`,
      ...o2,
      category: catBase,
      difficulty: 'medio',
      kind: 'complete',
      reference: `${book.name} (${book.verseRef})`,
      explanation: `Texto completo: "${book.verseStart} ${book.verseEnd}" (${book.verseRef}).`,
    });

    const o3 = makeFourOptions(
      book.keyPerson,
      sameTestamentPeers(14, 3).map((b) => b.keyPerson),
      baseSeed + 14
    );
    pushQ({
      id: `gen-b-${idx}-14`,
      text: `Complete (referência geral em ${book.name}): "O livro de ${book.name} traz em destaque a história de ___."`,
      ...o3,
      category: 'personagens',
      difficulty: 'facil',
      kind: 'complete',
      reference: `${book.name} (${book.division})`,
      explanation: `A narrativa de ${book.name} gira em torno de ${book.keyPerson}.`,
    });

    const o4 = makeFourOptions(
      book.keyPlace,
      sameTestamentPeers(15, 3).map((b) => b.keyPlace),
      baseSeed + 15
    );
    pushQ({
      id: `gen-b-${idx}-15`,
      text: `Complete (referência geral em ${book.name}): "O cenário principal de ${book.name} envolve ___."`,
      ...o4,
      category: 'historia_geografia',
      difficulty: 'medio',
      kind: 'complete',
      reference: `${book.name} (${book.division})`,
      explanation: `O livro se desenrola em conexão com ${book.keyPlace}.`,
    });

    const o5 = makeFourOptions(
      book.author,
      deterministicPick(ALL_AUTHORS, baseSeed + 16, 3, (a) => a === book.author),
      baseSeed + 16
    );
    pushQ({
      id: `gen-b-${idx}-16`,
      text: `Complete (referência geral em ${book.name}): "Na tradição bíblica, ${book.name} foi escrito por ___."`,
      ...o5,
      category: catBase,
      difficulty: 'dificil',
      kind: 'complete',
      reference: `${book.name} (${book.division})`,
      explanation: `A tradição atribui ${book.name} a ${book.author}.`,
    });
  }

  // 17–21. REFERÊNCIA (5 perguntas estilo Referência)
  {
    const o1 = makeFourOptions(
      book.verseRef,
      sameTestamentPeers(17, 3).map((b) => b.verseRef),
      baseSeed + 17
    );
    pushQ({
      id: `gen-b-${idx}-17`,
      text: `Qual é a referência bíblica de: "${book.verseStart} ${book.verseEnd}"?`,
      ...o1,
      category: 'profecias_sabedoria',
      difficulty: 'medio',
      kind: 'reference',
      reference: book.verseRef,
      explanation: `Esse versículo encontra-se em ${book.verseRef}.`,
    });

    const o2 = makeFourOptions(
      book.name,
      sameTestamentPeers(18, 3).map((b) => b.name),
      baseSeed + 18
    );
    pushQ({
      id: `gen-b-${idx}-18`,
      text: `Em qual livro bíblico encontramos o tema "${book.keyTheme}"?`,
      ...o2,
      category: catBase,
      difficulty: 'facil',
      kind: 'reference',
      reference: `Livro de ${book.name}`,
      explanation: `Esse é o eixo central do livro de ${book.name}.`,
    });

    const o3 = makeFourOptions(
      book.name,
      otherBooks(19, 3).map((b) => b.name),
      baseSeed + 19
    );
    pushQ({
      id: `gen-b-${idx}-19`,
      text: `Qual livro bíblico apresenta o episódio: "${book.keyEvent}"?`,
      ...o3,
      category: 'milagres_parabolas',
      difficulty: 'medio',
      kind: 'reference',
      reference: `Livro de ${book.name}`,
      explanation: `O episódio "${book.keyEvent}" pertence a ${book.name}.`,
    });

    const o4 = makeFourOptions(
      `${book.name} (cap. 1–${book.chapters})`,
      sameTestamentPeers(20, 3).map((b) => `${b.name} (cap. 1–${b.chapters})`),
      baseSeed + 20
    );
    pushQ({
      id: `gen-b-${idx}-20`,
      text: `Identifique a referência correta para o livro da divisão "${book.division}" com ${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}:`,
      ...o4,
      category: 'historia_geografia',
      difficulty: 'dificil',
      kind: 'reference',
      reference: `${book.name} (1–${book.chapters})`,
      explanation: `${book.name} pertence a "${book.division}" e soma ${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}.`,
    });

    const o5 = makeFourOptions(
      book.verseRef,
      otherBooks(21, 3).map((b) => b.verseRef),
      baseSeed + 21
    );
    pushQ({
      id: `gen-b-${idx}-21`,
      text: `Qual referência corresponde exatamente ao livro de ${book.name}?`,
      ...o5,
      category: catBase,
      difficulty: 'facil',
      kind: 'reference',
      reference: book.verseRef,
      explanation: `${book.verseRef} é um dos versículos marcantes de ${book.name}.`,
    });
  }

  // 22–29. VERDADE OU MENTIRA (8 perguntas V ou F)
  const wrongBookA = otherBooks(22, 1)[0];
  const wrongBookB = otherBooks(25, 1)[0];
  const wrongDiv = deterministicPick(ALL_DIVISIONS, baseSeed + 23, 1, (d) => d === book.division)[0];
  const wrongAuthor = deterministicPick(ALL_AUTHORS, baseSeed + 24, 1, (a) => a === book.author)[0];

  const tfItems: Array<{ text: string; isTrue: boolean; exp: string; diff: Difficulty }> = [
    {
      text: `Verdadeiro ou Falso: O livro de ${book.name} pertence ao ${book.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
      isTrue: true,
      exp: `Verdadeiro! ${book.name} faz parte do ${book.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: O livro de ${book.name} possui exatamente ${book.chapters + 5} capítulos.`,
      isTrue: false,
      exp: `Falso! ${book.name} possui ${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}.`,
      diff: 'dificil',
    },
    {
      text: `Verdadeiro ou Falso: ${book.name} faz parte da divisão bíblica "${book.division}".`,
      isTrue: true,
      exp: `Verdadeiro! ${book.name} integra a seção "${book.division}".`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: ${book.name} pertence à divisão "${wrongDiv}".`,
      isTrue: false,
      exp: `Falso! A divisão correta de ${book.name} é "${book.division}".`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: O versículo "${book.verseStart} ${book.verseEnd}" está em ${book.name}.`,
      isTrue: true,
      exp: `Verdadeiro! A referência exata é ${book.verseRef}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: A tradição atribui a escrita de ${book.name} a ${wrongAuthor}.`,
      isTrue: false,
      exp: `Falso! A autoria tradicional de ${book.name} é atribuída a ${book.author}.`,
      diff: 'dificil',
    },
    {
      text: `Verdadeiro ou Falso: O acontecimento "${book.keyEvent}" está associado a ${book.name}.`,
      isTrue: true,
      exp: `Verdadeiro! Esse fato integra a mensagem de ${book.name}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: O tema "${wrongBookA.keyTheme}" é o foco principal de ${book.name}.`,
      isTrue: false,
      exp: `Falso! Esse é o tema de ${wrongBookA.name}. O tema de ${book.name} é ${book.keyTheme}.`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: ${book.name} possui ${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}.`,
      isTrue: true,
      exp: `Verdadeiro! ${book.name} contém ${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}.`,
      diff: 'dificil',
    },
    {
      text: `Verdadeiro ou Falso: ${wrongBookB.keyPerson} são os personagens centrais de ${book.name}.`,
      isTrue: false,
      exp: `Falso! Os personagens centrais de ${book.name} são ${book.keyPerson}.`,
      diff: 'medio',
    },
  ];
  tfItems.forEach((tf, i) => {
    pushQ({
      id: `gen-b-${idx}-tf-${i}`,
      text: tf.text,
      options: ['Verdadeiro', 'Falso'],
      correctIndex: tf.isTrue ? 0 : 1,
      category: catBase,
      difficulty: tf.diff,
      kind: 'true_false',
      reference: book.verseRef,
      explanation: tf.exp,
    });
  });

  // 32–37. DESAFIO (proposto pelos próprios participantes, sem tempo)
  const challenges = [
    `Desafio livre sobre ${book.name}: os outros participantes propõem o desafio agora!`,
    `Desafio livre sobre ${book.name}: o grupo escolhe um desafio bíblico para o participante cumprir!`,
    `Desafio livre sobre ${book.name}: combine o desafio com o grupo e clique quando terminar.`,
    `Desafio livre sobre ${book.name}: proponham uma pergunta aberta ou tarefa sobre o livro.`,
    `Desafio livre sobre ${book.name}: sem limite de tempo — o grupo valida o cumprimento!`,
  ];
  challenges.forEach((chText, i) => {
    pushQ({
      id: `gen-b-${idx}-ch-${i}`,
      text: chText,
      options: ['Cumpriu o desafio', 'Não conseguiu'],
      correctIndex: 0,
      category: 'profecias_sabedoria',
      difficulty: 'medio',
      kind: 'challenge',
      isOralChallenge: true,
      reference: `${book.name} · Desafio do Grupo`,
      explanation: `Desafio livre concluído sobre ${book.name} (${book.division}, ${book.chapters} cap.).`,
    });
  });

  // 38–42. FALE UM VERSÍCULO (exclusivo da roleta de livros, espera clique)
  const speakPrompts = [
    `Fale em voz alta um versículo qualquer do livro de ${book.name}!`,
    `Diga um versículo qualquer encontrado no livro de ${book.name}!`,
    `Escolha e recite qualquer versículo do livro de ${book.name}!`,
    `Compartilhe em voz alta qualquer versículo do livro de ${book.name}!`,
  ];
  speakPrompts.forEach((spText, i) => {
    pushQ({
      id: `gen-b-${idx}-sp-${i}`,
      text: spText,
      options: ['Falou o versículo', 'Não conseguiu'],
      correctIndex: 0,
      category: catBase,
      difficulty: 'medio',
      kind: 'speak_verse',
      isOralChallenge: true,
      reference: `${book.name} (qualquer versículo)`,
      explanation: `Sugestão de exemplo: "${book.verseStart} ${book.verseEnd}" (${book.verseRef}).`,
    });
  });

  // 43–45. Extras de dificuldade Mestre/Difícil
  pushQ({
    id: `gen-b-${idx}-hd-1`,
    text: `Qual destas comparações sobre o tamanho de ${book.name} está CORRETA?`,
    options: [
      `Tem ${book.chapters} cap. (${book.chapters >= 20 ? 'livro longo' : book.chapters >= 6 ? 'livro médio' : 'livro curto'})`,
      `Tem ${book.chapters + 14} cap.`,
      `Tem exatamente ${Math.max(1, book.chapters - 12)} cap.`,
      `Tem mais capítulos que Salmos (150)`,
    ],
    correctIndex: 0,
    category: catBase,
    difficulty: 'dificil',
    kind: 'hard_question',
    reference: `Estrutura de ${book.name}`,
    explanation: `O livro de ${book.name} possui ${book.chapters} capítulos.`,
  });

  pushQ({
    id: `gen-b-${idx}-hd-2`,
    text: `Qual destes fatos NÃO pertence ao livro de ${book.name}?`,
    ...makeFourOptions(
      `${wrongBookA.keyEvent} (de ${wrongBookA.name})`,
      [
        book.keyEvent,
        `Tema: ${book.keyTheme}`,
        `Cenário: ${book.keyPlace}`,
      ],
      baseSeed + 41
    ),
    category: 'historia_geografia',
    difficulty: 'mestre',
    kind: 'hard_question',
    reference: `Contexto de ${book.name}`,
    explanation: `O fato "${wrongBookA.keyEvent}" pertence ao livro de ${wrongBookA.name}, não a ${book.name}.`,
  });

  return list;
}

export function buildCharacterQuestions(char: CanonicalCharacterFact): BibleQuestion[] {
  const idx = CANONICAL_CHARACTERS.findIndex((c) => c.name === char.name);
  const baseSeed = hashStr(char.name) + 999;
  const catBase: CategoryId =
    char.testament === 'AT' ? 'antigo_testamento' : 'novo_testamento';
  const otherChars = (offset: number, n = 3) =>
    deterministicPick(CANONICAL_CHARACTERS, baseSeed + offset, n, (c) => c.name === char.name);

  const list: BibleQuestion[] = [];
  const pushQ = (q: Omit<BibleQuestion, 'characters'>) =>
    list.push({ ...q, characters: [char.name] });

  // 1. Papel/Função
  {
    const o = makeFourOptions(
      char.role,
      otherChars(1, 3).map((c) => c.role),
      baseSeed + 1
    );
    pushQ({
      id: `gen-c-${idx}-01`,
      text: `Como ${char.name} é principalmente conhecido na história bíblica?`,
      ...o,
      category: 'personagens',
      difficulty: 'facil',
      book: char.books[0],
      reference: char.famousQuoteRef,
      explanation: `${char.name} é reconhecido como: ${char.role}.`,
    });
  }

  // 2. Testamento
  pushQ({
    id: `gen-c-${idx}-02`,
    text: `Em qual Testamento se concentra a história principal de ${char.name}?`,
    options: ['Antigo Testamento', 'Novo Testamento', 'Apenas em Provérbios', 'Fora do cânon'],
    correctIndex: char.testament === 'AT' ? 0 : 1,
    category: catBase,
    difficulty: 'facil',
    book: char.books[0],
    reference: `Livros: ${char.books.join(', ')}`,
    explanation: `A narrativa principal de ${char.name} aparece no ${char.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
  });

  // 3. Livro principal
  {
    const allBookNames = CANONICAL_BOOKS.map((b) => b.name);
    const distractors = deterministicPick(
      allBookNames,
      baseSeed + 3,
      3,
      (name) => char.books.includes(name)
    );
    const o = makeFourOptions(char.books[0], distractors, baseSeed + 3);
    pushQ({
      id: `gen-c-${idx}-03`,
      text: `Em qual destes livros bíblicos encontramos de forma central a trajetória de ${char.name}?`,
      ...o,
      category: catBase,
      difficulty: 'facil',
      book: char.books[0],
      reference: `Livro de ${char.books[0]}`,
      explanation: `${char.name} aparece em destaque em: ${char.books.join(', ')}.`,
    });
  }

  // 4–9. Lugares contextuais (múltiplas perguntas sobre locais ao redor do personagem)
  char.places.slice(0, 6).forEach((place, pIdx) => {
    const distractors = deterministicPick(
      CANONICAL_CHARACTERS.flatMap((c) => c.places),
      baseSeed + 10 + pIdx,
      3,
      (p) => char.places.includes(p)
    );
    const o = makeFourOptions(place, distractors, baseSeed + 10 + pIdx);
    pushQ({
      id: `gen-c-${idx}-pl-${pIdx}`,
      text: `Qual destes locais faz parte do contexto geográfico e das jornadas de ${char.name}?`,
      ...o,
      category: 'historia_geografia',
      difficulty: pIdx < 2 ? 'facil' : pIdx < 4 ? 'medio' : 'dificil',
      book: char.books[0],
      reference: `Contexto de ${char.name} (${char.books[0]})`,
      explanation: `${place} está ligado aos relatos envolvendo ${char.name}.`,
    });
  });

  // 10–15. Eventos contextuais ao redor do personagem
  char.contextEvents.slice(0, 6).forEach((evt, eIdx) => {
    const distractors = deterministicPick(
      CANONICAL_CHARACTERS.flatMap((c) => c.contextEvents),
      baseSeed + 30 + eIdx,
      3,
      (e) => char.contextEvents.includes(e)
    );
    const o = makeFourOptions(evt, distractors, baseSeed + 30 + eIdx);
    pushQ({
      id: `gen-c-${idx}-ev-${eIdx}`,
      text: `Qual episódio aconteceu no contexto da história de ${char.name}?`,
      ...o,
      category: 'milagres_parabolas',
      difficulty: eIdx < 2 ? 'facil' : eIdx < 4 ? 'medio' : 'dificil',
      book: char.books[0],
      reference: `História de ${char.name}`,
      explanation: `No contexto de ${char.name} encontramos: ${evt}.`,
    });
  });

  // 16–20. Companheiros / figuras relacionadas ao redor do personagem
  char.companions.slice(0, 5).forEach((comp, cIdx) => {
    const distractors = deterministicPick(
      CANONICAL_CHARACTERS.flatMap((c) => c.companions),
      baseSeed + 50 + cIdx,
      3,
      (x) => char.companions.includes(x) || x === char.name
    );
    const o = makeFourOptions(comp, distractors, baseSeed + 50 + cIdx);
    pushQ({
      id: `gen-c-${idx}-cp-${cIdx}`,
      text: `Quem fez parte do círculo, família ou contexto histórico ao lado de ${char.name}?`,
      ...o,
      category: 'personagens',
      difficulty: cIdx < 2 ? 'facil' : 'medio',
      book: char.books[0],
      reference: `Contexto de ${char.name}`,
      explanation: `${comp} atuou ou esteve presente na história envolvendo ${char.name}.`,
    });
  });

  // 21–26. COMPLETE (com referências gerais dentro do livro/contexto)
  {
    const o1 = makeFourOptions(
      char.quoteEnd,
      otherChars(21, 3).map((c) => c.quoteEnd),
      baseSeed + 21
    );
    pushQ({
      id: `gen-c-${idx}-cm-1`,
      text: `Complete a frase (${char.famousQuoteRef}): "${char.quoteStart} ..."`,
      ...o1,
      category: 'profecias_sabedoria',
      difficulty: 'facil',
      kind: 'complete',
      book: char.books[0],
      reference: `${char.books[0]} (${char.famousQuoteRef})`,
      explanation: `Texto completo: "${char.quoteStart} ${char.quoteEnd}" (${char.famousQuoteRef}).`,
    });

    const o2 = makeFourOptions(
      char.quoteStart,
      otherChars(22, 3).map((c) => c.quoteStart),
      baseSeed + 22
    );
    pushQ({
      id: `gen-c-${idx}-cm-2`,
      text: `Complete o início da passagem (${char.famousQuoteRef}): "... ${char.quoteEnd}"`,
      ...o2,
      category: catBase,
      difficulty: 'medio',
      kind: 'complete',
      book: char.books[0],
      reference: `${char.books[0]} (${char.famousQuoteRef})`,
      explanation: `Texto completo: "${char.quoteStart} ${char.quoteEnd}".`,
    });

    const o3 = makeFourOptions(
      char.role,
      otherChars(23, 3).map((c) => c.role),
      baseSeed + 23
    );
    pushQ({
      id: `gen-c-${idx}-cm-3`,
      text: `Complete (referência geral em ${char.books[0]}): "Na Bíblia, ${char.name} é lembrado como ___."`,
      ...o3,
      category: 'personagens',
      difficulty: 'facil',
      kind: 'complete',
      book: char.books[0],
      reference: `${char.books[0]} (${char.books.join(', ')})`,
      explanation: `${char.name}: ${char.role}.`,
    });

    const o4 = makeFourOptions(
      char.places[0],
      otherChars(24, 3).map((c) => c.places[0]),
      baseSeed + 24
    );
    pushQ({
      id: `gen-c-${idx}-cm-4`,
      text: `Complete (referência geral em ${char.books[0]}): "Um dos locais mais marcantes na trajetória de ${char.name} é ___."`,
      ...o4,
      category: 'historia_geografia',
      difficulty: 'medio',
      kind: 'complete',
      book: char.books[0],
      reference: `${char.books[0]} (${char.books.join(', ')})`,
      explanation: `${char.places[0]} integra diretamente a narrativa de ${char.name}.`,
    });

    const o5 = makeFourOptions(
      char.contextEvents[0],
      otherChars(25, 3).map((c) => c.contextEvents[0]),
      baseSeed + 25
    );
    pushQ({
      id: `gen-c-${idx}-cm-5`,
      text: `Complete (referência geral em ${char.books[0]}): "Um episódio marcante no tempo de ${char.name} foi ___."`,
      ...o5,
      category: 'milagres_parabolas',
      difficulty: 'medio',
      kind: 'complete',
      book: char.books[0],
      reference: `${char.books[0]} (${char.books.join(', ')})`,
      explanation: `${char.name} está ligado a ${char.contextEvents[0]}.`,
    });
  }

  // 27–36. VERDADE OU MENTIRA (10 perguntas V ou F)
  const wCharA = otherChars(27, 1)[0];
  const wCharB = otherChars(29, 1)[0];
  const charTF: Array<{ text: string; isTrue: boolean; exp: string; diff: Difficulty }> = [
    {
      text: `Verdadeiro ou Falso: A história principal de ${char.name} está no ${char.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
      isTrue: true,
      exp: `Verdadeiro! ${char.name} pertence ao contexto do ${char.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: ${char.places[0]} faz parte dos cenários históricos de ${char.name}.`,
      isTrue: true,
      exp: `Verdadeiro! Os locais de ${char.name} incluem: ${char.places.join(', ')}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: ${wCharA.contextEvents[0]} aconteceu no contexto da vida de ${char.name}.`,
      isTrue: false,
      exp: `Falso! Esse episódio pertence ao contexto de ${wCharA.name}.`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: ${char.companions[0]} está ligado ao contexto histórico de ${char.name}.`,
      isTrue: true,
      exp: `Verdadeiro! ${char.companions[0]} faz parte das relações de ${char.name}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: O livro de ${char.books[0]} traz relatos envolvendo ${char.name}.`,
      isTrue: true,
      exp: `Verdadeiro! ${char.name} aparece em ${char.books.join(', ')}.`,
      diff: 'facil',
    },
    {
      text: `Verdadeiro ou Falso: "${char.role}" descreve corretamente ${wCharB.name}.`,
      isTrue: false,
      exp: `Falso! Essa descrição pertence a ${char.name}.`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: A passagem "${char.quoteStart} ${char.quoteEnd}" está ligada a ${char.name}.`,
      isTrue: true,
      exp: `Verdadeiro! Referência: ${char.famousQuoteRef}.`,
      diff: 'medio',
    },
    {
      text: `Verdadeiro ou Falso: ${char.contextEvents[char.contextEvents.length - 1]} ocorreu no contexto de ${char.name}.`,
      isTrue: true,
      exp: `Verdadeiro! Esse fato integra a trajetória de ${char.name}.`,
      diff: 'dificil',
    },
    {
      text: `Verdadeiro ou Falso: ${wCharB.places[0]} é o principal cenário atribuído a ${char.name}.`,
      isTrue: false,
      exp: `Falso! ${wCharB.places[0]} está ligado principalmente a ${wCharB.name}.`,
      diff: 'dificil',
    },
    {
      text: `Verdadeiro ou Falso: "${char.name}" viveu exclusivamente no ${char.testament === 'AT' ? 'Novo Testamento' : 'Antigo Testamento'}.`,
      isTrue: false,
      exp: `Falso! A narrativa de ${char.name} pertence ao ${char.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}.`,
      diff: 'facil',
    },
  ];
  charTF.forEach((tf, i) => {
    pushQ({
      id: `gen-c-${idx}-tf-${i}`,
      text: tf.text,
      options: ['Verdadeiro', 'Falso'],
      correctIndex: tf.isTrue ? 0 : 1,
      category: 'personagens',
      difficulty: tf.diff,
      kind: 'true_false',
      book: char.books[0],
      reference: char.famousQuoteRef,
      explanation: tf.exp,
    });
  });

  // 37–40. DESAFIO (proposto pelos próprios participantes, sem tempo)
  const charChallenges = [
    `Desafio livre sobre ${char.name}: os outros participantes propõem o desafio agora!`,
    `Desafio livre sobre ${char.name}: o grupo escolhe um desafio bíblico para o participante cumprir!`,
    `Desafio livre sobre ${char.name}: combine o desafio com o grupo e clique quando terminar.`,
    `Desafio livre sobre ${char.name}: sem limite de tempo — o grupo valida o cumprimento!`,
  ];
  charChallenges.forEach((text, i) => {
    pushQ({
      id: `gen-c-${idx}-ch-${i}`,
      text,
      options: ['Cumpriu o desafio', 'Não conseguiu'],
      correctIndex: 0,
      category: 'personagens',
      difficulty: 'medio',
      kind: 'challenge',
      isOralChallenge: true,
      book: char.books[0],
      reference: `${char.name} · Desafio do Grupo`,
      explanation: `Desafio livre concluído sobre ${char.name} (${char.role}).`,
    });
  });

  // 41–43. Perguntas Difíceis extras
  pushQ({
    id: `gen-c-${idx}-hd-1`,
    text: `Qual destas afirmações NÃO faz parte do contexto de ${char.name}?`,
    ...makeFourOptions(
      wCharA.contextEvents[0],
      [
        char.contextEvents[0],
        `Local: ${char.places[0]}`,
        `Companheiro(a): ${char.companions[0]}`,
      ],
      baseSeed + 71
    ),
    category: 'historia_geografia',
    difficulty: 'dificil',
    kind: 'hard_question',
    book: char.books[0],
    reference: `Contexto de ${char.name}`,
    explanation: `"${wCharA.contextEvents[0]}" pertence ao contexto de ${wCharA.name}.`,
  });

  pushQ({
    id: `gen-c-${idx}-hd-2`,
    text: `Qual referência bíblica registra a frase marcante ligada a ${char.name}: "${char.quoteStart} ${char.quoteEnd}"?`,
    ...makeFourOptions(
      char.famousQuoteRef,
      otherChars(72, 3).map((c) => c.famousQuoteRef),
      baseSeed + 72
    ),
    category: 'profecias_sabedoria',
    difficulty: 'mestre',
    kind: 'hard_question',
    book: char.books[0],
    reference: char.famousQuoteRef,
    explanation: `A referência correta é ${char.famousQuoteRef}.`,
  });

  // Extra contextual questions so every single character has 40+ unique questions
  {
    const oRef = makeFourOptions(
      char.famousQuoteRef,
      otherChars(81, 3).map((c) => c.famousQuoteRef),
      baseSeed + 81
    );
    pushQ({
      id: `gen-c-${idx}-ex-ref`,
      text: `Qual destas referências bíblicas está diretamente associada à história de ${char.name}?`,
      ...oRef,
      category: catBase,
      difficulty: 'medio',
      kind: 'reference',
      book: char.books[0],
      reference: char.famousQuoteRef,
      explanation: `${char.famousQuoteRef} traz uma passagem marcante ligada a ${char.name}.`,
    });

    const lastPlace = char.places[char.places.length - 1];
    pushQ({
      id: `gen-c-${idx}-ex-tf1`,
      text: `Verdadeiro ou Falso: "${lastPlace}" é um local que aparece no contexto geográfico de ${char.name}.`,
      options: ['Verdadeiro', 'Falso'],
      correctIndex: 0,
      category: 'historia_geografia',
      difficulty: 'medio',
      kind: 'true_false',
      book: char.books[0],
      reference: `Livro de ${char.books[0]}`,
      explanation: `Verdadeiro! Os relatos de ${char.name} passam por ${char.places.join(', ')}.`,
    });

    const lastComp = char.companions[char.companions.length - 1];
    pushQ({
      id: `gen-c-${idx}-ex-tf2`,
      text: `Verdadeiro ou Falso: "${lastComp}" pertenceu ao contexto histórico de ${char.name}.`,
      options: ['Verdadeiro', 'Falso'],
      correctIndex: 0,
      category: 'personagens',
      difficulty: 'dificil',
      kind: 'true_false',
      book: char.books[0],
      reference: `Contexto de ${char.name}`,
      explanation: `Verdadeiro! ${lastComp} faz parte do contexto de ${char.name}.`,
    });

    const oComp = makeFourOptions(
      char.companions[char.companions.length - 1],
      otherChars(84, 3).map((c) => c.companions[0]),
      baseSeed + 84
    );
    pushQ({
      id: `gen-c-${idx}-ex-cp`,
      text: `Complete: "No círculo ou época de ${char.name}, também esteve presente ___."`,
      ...oComp,
      category: 'personagens',
      difficulty: 'dificil',
      kind: 'complete',
      book: char.books[0],
      reference: `Contexto de ${char.name}`,
      explanation: `${char.companions[char.companions.length - 1]} faz parte dos relatos ligados a ${char.name}.`,
    });

    pushQ({
      id: `gen-c-${idx}-ex-tf3`,
      text: `Verdadeiro ou Falso: O livro de ${wCharA.books[0]} é a principal fonte da história de ${char.name}.`,
      options: ['Verdadeiro', 'Falso'],
      correctIndex: char.books.includes(wCharA.books[0]) ? 0 : 1,
      category: catBase,
      difficulty: 'medio',
      kind: 'true_false',
      book: char.books[0],
      reference: `Livros: ${char.books.join(', ')}`,
      explanation: `Os livros principais de ${char.name} são: ${char.books.join(', ')}.`,
    });

    pushQ({
      id: `gen-c-${idx}-ex-ch`,
      text: `Desafio sobre ${char.name}: cite pelo menos um livro bíblico onde sua história é registrada e resuma seu papel.`,
      options: ['Cumpriu o desafio', 'Não conseguiu'],
      correctIndex: 0,
      category: 'personagens',
      difficulty: 'facil',
      kind: 'challenge',
      isOralChallenge: true,
      book: char.books[0],
      reference: char.famousQuoteRef,
      explanation: `${char.name} (${char.role}) aparece em: ${char.books.join(', ')}.`,
    });
  }

  return list;
}

// Cache generated pools once in memory for instant zero-lag gameplay
let cachedBookQuestions: Record<string, BibleQuestion[]> | null = null;
let cachedCharacterQuestions: Record<string, BibleQuestion[]> | null = null;
let cachedAllGenerated: BibleQuestion[] | null = null;

export function getBookGeneratedMap(): Record<string, BibleQuestion[]> {
  if (!cachedBookQuestions) {
    cachedBookQuestions = {};
    for (const b of CANONICAL_BOOKS) {
      cachedBookQuestions[b.name] = buildBookQuestions(b);
    }
  }
  return cachedBookQuestions;
}

export function getCharacterGeneratedMap(): Record<string, BibleQuestion[]> {
  if (!cachedCharacterQuestions) {
    cachedCharacterQuestions = {};
    for (const c of CANONICAL_CHARACTERS) {
      cachedCharacterQuestions[c.name] = buildCharacterQuestions(c);
    }
  }
  return cachedCharacterQuestions;
}

export function getAllGeneratedQuestions(): BibleQuestion[] {
  if (!cachedAllGenerated) {
    const books = Object.values(getBookGeneratedMap()).flat();
    const chars = Object.values(getCharacterGeneratedMap()).flat();
    cachedAllGenerated = [...books, ...chars];
  }
  return cachedAllGenerated;
}
