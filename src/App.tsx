import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  Forward,
  Play,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { ErrorGifCard } from './components/ErrorGifCard';
import { FireworksOverlay } from './components/FireworksOverlay';
import { PodiumView } from './components/PodiumView';
import { RouletteWheel } from './components/RouletteWheel';
import { ScoreboardModal } from './components/ScoreboardModal';
import { SettingsModal } from './components/SettingsModal';
import {
  CATEGORIES,
  CATEGORY_MAP,
  DIFFICULTY_MAP,
  PLAYER_COLORS,
  QUESTIONS_PER_PHASE_PER_PLAYER,
  getDifficultyForPhase,
} from './data/metadata';
import {
  buildWheelSlices,
  getQuestionsPool,
  pickNextQuestion,
} from './data/questions';
import { getWallpaperById } from './data/wallpapers';
import {
  BibleQuestion,
  GameScreen,
  GameSettings,
  LastMatchSummary,
  Player,
  TurnStage,
  WheelSlice,
} from './types/game';
import { playCorrectFireworks, playWheelTick, playWrongOops } from './utils/sound';

const SETTINGS_STORAGE_KEY = 'roleta-biblica-settings-v1';
const LAST_MATCH_STORAGE_KEY = 'roleta-biblica-last-match-v1';

const DEFAULT_SETTINGS: GameSettings = {
  wallpaperId: 'star_bethlehem',
  startingDifficulty: 'facil',
  selectionMode: 'categories',
  selectedCategories: CATEGORIES.map((c) => c.id),
  selectedBook: 'Gênesis',
  selectedCharacter: 'Moisés',
  timerEnabled: false,
  timerSeconds: 30,
  allowPassToNext: true,
  soundEnabled: true,
  players: [
    { id: 'p-1', name: 'Jogador 1', color: PLAYER_COLORS[0] },
    { id: 'p-2', name: 'Jogador 2', color: PLAYER_COLORS[1] },
  ],
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      allowPassToNext:
        typeof parsed.allowPassToNext === 'boolean'
          ? parsed.allowPassToNext
          : DEFAULT_SETTINGS.allowPassToNext,
      players:
        Array.isArray(parsed.players) && parsed.players.length > 0
          ? parsed.players
          : DEFAULT_SETTINGS.players,
      selectedCategories:
        Array.isArray(parsed.selectedCategories) &&
        parsed.selectedCategories.length > 0
          ? parsed.selectedCategories
          : DEFAULT_SETTINGS.selectedCategories,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadLastMatch(): LastMatchSummary | null {
  try {
    const raw = localStorage.getItem(LAST_MATCH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LastMatchSummary;
  } catch {
    return null;
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [lastMatch, setLastMatch] = useState<LastMatchSummary | null>(loadLastMatch);

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [turnStage, setTurnStage] = useState<TurnStage>('SPIN');
  const [players, setPlayers] = useState<Player[]>([]);
  // Who spun the wheel and owns this turn slot in the 5-per-player phase rotation
  const [turnOwnerIndex, setTurnOwnerIndex] = useState(0);
  // Who is currently answering (can differ when question is passed!)
  const [activeResponderIndex, setActiveResponderIndex] = useState(0);
  const [passCount, setPassCount] = useState(0);
  const [currentTurnMaxTime, setCurrentTurnMaxTime] = useState(settings.timerSeconds);
  const [currentTurnPoints, setCurrentTurnPoints] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(1);

  const [activeSlice, setActiveSlice] = useState<WheelSlice | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<BibleQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [lastPointsEarned, setLastPointsEarned] = useState(0);
  const [errorSeed, setErrorSeed] = useState(0);
  const [showFireworks, setShowFireworks] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(settings.timerSeconds);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  const usedQuestionIdsRef = useRef<Set<string>>(new Set());
  const fireworksTimerRef = useRef<number | null>(null);

  const wallpaper = useMemo(
    () => getWallpaperById(settings.wallpaperId),
    [settings.wallpaperId]
  );

  useEffect(() => {
    setWallpaperFailed(false);
  }, [settings.wallpaperId]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    return () => {
      if (fireworksTimerRef.current !== null) {
        window.clearTimeout(fireworksTimerRef.current);
      }
    };
  }, []);

  const currentDifficultyId = getDifficultyForPhase(
    settings.startingDifficulty,
    currentPhase
  );
  const currentDifficulty = DIFFICULTY_MAP[currentDifficultyId];
  const nextDifficulty =
    DIFFICULTY_MAP[getDifficultyForPhase(settings.startingDifficulty, currentPhase + 1)];

  const questionPool = useMemo(() => getQuestionsPool(settings), [settings]);
  const wheelSlices = useMemo(() => buildWheelSlices(settings), [settings]);

  const modeLabel = useMemo(() => {
    if (settings.selectionMode === 'book') {
      return `Livro: ${settings.selectedBook}`;
    }
    if (settings.selectionMode === 'character') {
      return `Personagem: ${settings.selectedCharacter}`;
    }
    const count = settings.selectedCategories.length;
    return count === CATEGORIES.length
      ? 'Todas as categorias'
      : `${count} categorias selecionadas`;
  }, [settings]);

  const turnOwner = players[turnOwnerIndex] ?? null;
  const activeResponder = players[activeResponderIndex] ?? null;

  const canPassQuestion =
    settings.allowPassToNext &&
    players.length > 1 &&
    passCount < players.length - 1;

  const nextPassIndex =
    players.length > 0 ? (activeResponderIndex + 1) % players.length : 0;
  const nextPassPlayer = players[nextPassIndex] ?? null;
  const nextPassTimeSeconds = Math.max(5, Math.floor(currentTurnMaxTime / 2));
  const nextPassPoints = Math.max(10, Math.floor(currentTurnPoints / 2));

  const saveMatchToStorage = useCallback(
    (finalPlayers: Player[], phasesCompleted: number) => {
      const ranked = [...finalPlayers].sort((a, b) => b.score - a.score);
      const summary: LastMatchSummary = {
        date: new Date().toLocaleDateString('pt-BR'),
        modeLabel,
        phasesPlayed: phasesCompleted,
        players: ranked.map((p) => ({
          name: p.name,
          color: p.color,
          score: p.score,
          correct: p.correct,
          wrong: p.wrong,
        })),
      };
      setLastMatch(summary);
      try {
        localStorage.setItem(LAST_MATCH_STORAGE_KEY, JSON.stringify(summary));
      } catch {
        // Ignore storage errors
      }
    },
    [modeLabel]
  );

  const startNewGame = useCallback(() => {
    const initialized: Player[] = settings.players.map((p, idx) => ({
      id: p.id,
      name: p.name.trim() || `Jogador ${idx + 1}`,
      color: p.color,
      score: 0,
      correct: 0,
      wrong: 0,
      phaseAnswered: 0,
      streak: 0,
      bestStreak: 0,
    }));

    usedQuestionIdsRef.current = new Set();
    setPlayers(initialized);
    setTurnOwnerIndex(0);
    setActiveResponderIndex(0);
    setPassCount(0);
    setCurrentTurnMaxTime(settings.timerSeconds);
    setCurrentPhase(1);
    setActiveSlice(null);
    setCurrentQuestion(null);
    setSelectedOption(null);
    setTimedOut(false);
    setLastPointsEarned(0);
    setShowFireworks(false);
    setTurnStage('SPIN');
    setConfirmEndOpen(false);
    setScreen('PLAYING');
  }, [settings.players, settings.timerSeconds]);

  const triggerFireworksBurst = useCallback(() => {
    setShowFireworks(false);
    requestAnimationFrame(() => {
      setShowFireworks(true);
    });
    if (fireworksTimerRef.current !== null) {
      window.clearTimeout(fireworksTimerRef.current);
    }
    fireworksTimerRef.current = window.setTimeout(() => {
      setShowFireworks(false);
    }, 3400);
  }, []);

  const handleWheelResult = useCallback(
    (slice: WheelSlice) => {
      setActiveSlice(slice);
      const picked = pickNextQuestion(
        questionPool,
        slice.categoryId,
        currentDifficultyId,
        usedQuestionIdsRef.current,
        slice.specialType
      );
      if (!picked) return;

      let basePoints = currentDifficulty.points;
      if (slice.specialType === 'half_points') {
        basePoints = Math.max(10, Math.floor(currentDifficulty.points / 2));
      } else if (slice.specialType === 'double_points') {
        basePoints = currentDifficulty.points * 2;
      } else if (slice.specialType === 'hard_question') {
        basePoints = Math.round(currentDifficulty.points * 1.5);
      }

      usedQuestionIdsRef.current.add(picked.id);
      setCurrentQuestion(picked);
      setSelectedOption(null);
      setTimedOut(false);
      setLastPointsEarned(0);
      setActiveResponderIndex(turnOwnerIndex);
      setPassCount(0);
      setCurrentTurnMaxTime(settings.timerSeconds);
      setCurrentTurnPoints(basePoints);
      setTimeLeft(settings.timerSeconds);
      setTurnStage('QUESTION');
    },
    [
      currentDifficulty.points,
      currentDifficultyId,
      questionPool,
      settings.timerSeconds,
      turnOwnerIndex,
    ]
  );

  const handlePassQuestion = useCallback(() => {
    if (!canPassQuestion || turnStage !== 'QUESTION') return;
    const halvedTime = Math.max(5, Math.floor(currentTurnMaxTime / 2));
    const halvedPoints = Math.max(10, Math.floor(currentTurnPoints / 2));
    setActiveResponderIndex(nextPassIndex);
    setPassCount((c) => c + 1);
    setCurrentTurnMaxTime(halvedTime);
    setCurrentTurnPoints(halvedPoints);
    setTimeLeft(halvedTime);
    playWheelTick(settings.soundEnabled);
  }, [
    canPassQuestion,
    currentTurnMaxTime,
    currentTurnPoints,
    nextPassIndex,
    settings.soundEnabled,
    turnStage,
  ]);

  const resolveAnswer = useCallback(
    (optionIdx: number | null, isTimeout = false) => {
      if (!currentQuestion || turnStage !== 'QUESTION') return;

      const isCorrect = optionIdx !== null && optionIdx === currentQuestion.correctIndex;
      setSelectedOption(optionIdx);
      setTimedOut(isTimeout);

      setPlayers((prev) =>
        prev.map((p, idx) => {
          const isResponder = idx === activeResponderIndex;
          const isOwner = idx === turnOwnerIndex;
          if (!isResponder && !isOwner) return p;

          let next = { ...p };
          // Turn slot always counts toward the player who spun the wheel
          if (isOwner) {
            next.phaseAnswered = p.phaseAnswered + 1;
          }
          // Points and streak always go to the player who actually answered
          if (isResponder) {
            if (isCorrect) {
              const newStreak = p.streak + 1;
              const reducedStreakBonus = Math.floor(
                currentDifficulty.streakBonus / Math.pow(2, passCount)
              );
              const bonus = newStreak >= 2 ? reducedStreakBonus : 0;
              const earned = currentTurnPoints + bonus;
              setLastPointsEarned(earned);
              next.score = p.score + earned;
              next.correct = p.correct + 1;
              next.streak = newStreak;
              next.bestStreak = Math.max(p.bestStreak, newStreak);
            } else {
              setLastPointsEarned(0);
              next.wrong = p.wrong + 1;
              next.streak = 0;
            }
          }
          return next;
        })
      );

      if (isCorrect) {
        playCorrectFireworks(settings.soundEnabled);
        triggerFireworksBurst();
      } else {
        setErrorSeed((s) => s + 1);
        playWrongOops(settings.soundEnabled);
      }

      setTurnStage('FEEDBACK');
    },
    [
      activeResponderIndex,
      currentDifficulty.streakBonus,
      currentQuestion,
      currentTurnPoints,
      passCount,
      settings.soundEnabled,
      triggerFireworksBurst,
      turnOwnerIndex,
      turnStage,
    ]
  );

  const isTimerActiveForTurn =
    settings.timerEnabled &&
    activeSlice?.specialType !== 'challenge' &&
    activeSlice?.specialType !== 'speak_verse' &&
    !currentQuestion?.isOralChallenge;

  // Countdown timer during QUESTION stage (never runs on Challenge / Speak Verse)
  useEffect(() => {
    if (screen !== 'PLAYING' || turnStage !== 'QUESTION' || !isTimerActiveForTurn) {
      return;
    }
    if (timeLeft <= 0) {
      if (canPassQuestion) {
        return;
      }
      resolveAnswer(null, true);
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [
    canPassQuestion,
    isTimerActiveForTurn,
    resolveAnswer,
    screen,
    timeLeft,
    turnStage,
  ]);

  const handleNextTurn = useCallback(() => {
    setShowFireworks(false);

    const allFinishedPhase = players.every(
      (p) => p.phaseAnswered >= QUESTIONS_PER_PHASE_PER_PLAYER
    );
    if (allFinishedPhase) {
      setScreen('PHASE_SUMMARY');
      return;
    }

    let nextIdx = (turnOwnerIndex + 1) % players.length;
    for (let step = 0; step < players.length; step++) {
      if (players[nextIdx].phaseAnswered < QUESTIONS_PER_PHASE_PER_PLAYER) {
        break;
      }
      nextIdx = (nextIdx + 1) % players.length;
    }

    setTurnOwnerIndex(nextIdx);
    setActiveResponderIndex(nextIdx);
    setPassCount(0);
    setActiveSlice(null);
    setCurrentQuestion(null);
    setSelectedOption(null);
    setTimedOut(false);
    setTurnStage('SPIN');
  }, [players, turnOwnerIndex]);

  const handleStartNextPhase = useCallback(() => {
    setPlayers((prev) => prev.map((p) => ({ ...p, phaseAnswered: 0 })));
    setCurrentPhase((ph) => ph + 1);
    setTurnOwnerIndex(0);
    setActiveResponderIndex(0);
    setPassCount(0);
    setActiveSlice(null);
    setCurrentQuestion(null);
    setSelectedOption(null);
    setTimedOut(false);
    setTurnStage('SPIN');
    setScreen('PLAYING');
  }, []);

  const handleEndGameToPodium = useCallback(() => {
    setConfirmEndOpen(false);
    setShowFireworks(false);
    saveMatchToStorage(players, currentPhase);
    setScreen('PODIUM');
  }, [currentPhase, players, saveMatchToStorage]);

  const isAnswerCorrect =
    currentQuestion !== null &&
    selectedOption !== null &&
    selectedOption === currentQuestion.correctIndex;

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-clip transition-colors duration-300 ${wallpaper.textClass}`}
      style={{ background: wallpaper.cssBackground }}
    >
      {/* Biblical Illustration Wallpaper Layer */}
      {wallpaper.imageUrl && !wallpaperFailed && (
        <img
          src={wallpaper.imageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setWallpaperFailed(true)}
          className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover"
        />
      )}

      {/* Contrast Scrim */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 ${wallpaper.scrimClass}`}
      />

      {/* Fireworks Canvas */}
      <FireworksOverlay
        active={showFireworks || screen === 'PODIUM'}
        continuous={screen === 'PODIUM'}
      />

      {/* Top HUD Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            if (screen === 'PLAYING' || screen === 'PHASE_SUMMARY') {
              setConfirmEndOpen(true);
            } else {
              setScreen('TITLE_MENU');
            }
          }}
          className="cursor-pointer font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 sm:text-2xl"
        >
          Quem sabe, GIRA!
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setScoreboardOpen(true)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${wallpaper.subtleCardClass}`}
          >
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>Placar</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            aria-label={settings.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-90 shrink-0 ${wallpaper.subtleCardClass}`}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-500" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-60" />
            )}
          </button>

          {(screen === 'PLAYING' || screen === 'PHASE_SUMMARY') && (
            <button
              type="button"
              onClick={() => setConfirmEndOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-600/90 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
            >
              <Flag className="h-4 w-4" />
              <span>Terminar</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`relative z-10 mx-auto w-full px-4 pb-8 sm:px-6 ${
          screen === 'PLAYING' && turnStage === 'SPIN'
            ? 'max-w-7xl'
            : 'max-w-6xl'
        }`}
      >
        {/* ================= TITLE MENU (Clean Centered Hero) ================= */}
        {screen === 'TITLE_MENU' && (
          <div className="animate-panel-enter mx-auto flex min-h-[calc(100vh-110px)] max-w-2xl flex-col items-center justify-center py-8">
            <div className={`flex w-full flex-col items-center rounded-3xl p-8 text-center sm:p-10 ${wallpaper.cardClass}`}>
              <p className={`text-sm font-medium ${wallpaper.mutedTextClass}`}>
                {modeLabel} · Nível {DIFFICULTY_MAP[settings.startingDifficulty].label}
              </p>

              <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
                Gire a roleta e celebre a Palavra
              </h1>

              <p className={`mt-4 max-w-lg text-base leading-relaxed sm:text-lg ${wallpaper.mutedTextClass}`}>
                Desafie família e amigos em fases de 5 perguntas por participante. A cada nova fase, a dificuldade sobe — acerte para soltar fogos de artifício e conquiste o pódio!
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startNewGame}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-8 py-3.5 text-base font-semibold text-stone-950 shadow-xl shadow-amber-950/30 transition-all hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Começar Jogo
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3.5 text-base font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${wallpaper.subtleCardClass}`}
                >
                  <Settings className="h-5 w-5 text-amber-500" />
                  Configurações
                </button>
              </div>

              <div className={`mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs ${wallpaper.mutedTextClass}`}>
                <span>{settings.players.length} participante(s):</span>
                {settings.players.map((p, idx) => (
                  <span key={p.id} className="inline-flex items-center gap-1.5 font-medium">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span>
                      {p.name || `Jogador ${idx + 1}`}
                      {idx < settings.players.length - 1 ? ',' : ''}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= ACTIVE PLAY ================= */}
        {screen === 'PLAYING' && turnOwner && activeResponder && (
          <div className="mx-auto flex flex-col gap-3">
            {/* Compact Status Bar */}
            <div
              className={`mx-auto flex w-full max-w-5xl flex-col gap-2.5 rounded-2xl px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${wallpaper.cardClass}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow"
                  style={{ backgroundColor: activeResponder.color }}
                >
                  {activeResponder.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className={`text-xs ${wallpaper.mutedTextClass}`}>
                    {passCount > 0 && turnStage === 'QUESTION'
                      ? `Repassada de ${turnOwner.name} · Tempo e pontos reduzidos`
                      : `Vez de jogar · Fase ${currentPhase} · Nível ${currentDifficulty.label}`}
                  </p>
                  <h2 className="truncate text-base font-bold sm:text-lg">
                    {activeResponder.name}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                <span className="tabular-nums">
                  <span className={wallpaper.mutedTextClass}>Rodada: </span>
                  <strong>
                    {Math.min(
                      turnOwner.phaseAnswered + 1,
                      QUESTIONS_PER_PHASE_PER_PLAYER
                    )}
                    /{QUESTIONS_PER_PHASE_PER_PLAYER}
                  </strong>
                </span>
                <span className="tabular-nums">
                  <span className={wallpaper.mutedTextClass}>Pontos: </span>
                  <strong className="font-mono text-amber-500">
                    {activeResponder.score}
                  </strong>
                </span>
                <span className="tabular-nums">
                  <span className={wallpaper.mutedTextClass}>Valor: </span>
                  <strong>
                    {turnStage === 'SPIN' ? currentDifficulty.points : currentTurnPoints} pts
                  </strong>
                  {passCount > 0 && turnStage === 'QUESTION' && (
                    <span className={`ml-1 text-xs line-through ${wallpaper.mutedTextClass}`}>
                      {currentDifficulty.points}
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Stage 1: FULL-PROPORTION GIANT ROULETTE */}
            {turnStage === 'SPIN' && (
              <div className="animate-panel-enter flex min-h-[calc(100vh-150px)] w-full flex-col items-center justify-center gap-3 py-1">
                <RouletteWheel
                  slices={wheelSlices}
                  soundEnabled={settings.soundEnabled}
                  focusLabel={
                    settings.selectionMode === 'categories'
                      ? `${modeLabel} · ${wheelSlices.length} setores`
                      : `Modo focado · ${modeLabel}`
                  }
                  onResult={handleWheelResult}
                />

                {/* Quiet inline progress strip */}
                <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-xl px-4 py-2 text-xs ${wallpaper.subtleCardClass}`}>
                  {players.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center gap-1.5 ${
                        idx === turnOwnerIndex ? 'font-bold opacity-100' : 'opacity-75'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span>{p.name}</span>
                      <span className="font-mono tabular-nums text-amber-500">
                        {p.score}
                      </span>
                      <span className={`tabular-nums ${wallpaper.mutedTextClass}`}>
                        ({p.phaseAnswered}/{QUESTIONS_PER_PHASE_PER_PLAYER})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stage 2 & 3: QUESTION & FEEDBACK */}
            {(turnStage === 'QUESTION' || turnStage === 'FEEDBACK') &&
              currentQuestion && (
                <div
                  className={`animate-panel-enter mx-auto mt-2 w-full max-w-4xl rounded-3xl p-5 sm:p-8 ${wallpaper.cardClass}`}
                >
                  {/* Metadata + Timer + Pass Row */}
                  <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${wallpaper.borderClass}`}>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold sm:text-sm">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            activeSlice?.color ??
                            CATEGORY_MAP[currentQuestion.category].color,
                        }}
                      />
                      <span>
                        {activeSlice && activeSlice.specialType !== 'normal'
                          ? activeSlice.label
                          : CATEGORY_MAP[currentQuestion.category].label}
                      </span>
                      <span aria-hidden="true" className={wallpaper.mutedTextClass}>
                        ·
                      </span>
                      <span className={wallpaper.mutedTextClass}>
                        {currentQuestion.isOralChallenge
                          ? 'Sem limite de tempo'
                          : `Nível ${DIFFICULTY_MAP[currentQuestion.difficulty].label}`}
                      </span>
                      <span aria-hidden="true" className={wallpaper.mutedTextClass}>
                        ·
                      </span>
                      <span className={wallpaper.mutedTextClass}>
                        {currentQuestion.book}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {isTimerActiveForTurn && turnStage === 'QUESTION' && (
                        <div
                          className={`flex items-center gap-1.5 font-mono text-base font-bold tabular-nums ${
                            timeLeft <= 8 ? 'text-rose-500' : 'text-amber-500'
                          }`}
                        >
                          <Clock className="h-4 w-4" />
                          <span>{formatTimer(timeLeft)}</span>
                        </div>
                      )}

                      {turnStage === 'QUESTION' && canPassQuestion && nextPassPlayer && (
                        <button
                          type="button"
                          onClick={handlePassQuestion}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/18 px-3 py-1.5 text-xs font-semibold text-amber-500 transition-colors hover:bg-amber-500 hover:text-stone-950 whitespace-nowrap shrink-0 sm:text-sm"
                        >
                          <Forward className="h-4 w-4" />
                          <span>
                            Repassar para {nextPassPlayer.name}
                            {isTimerActiveForTurn
                              ? ` · ${formatTimer(nextPassTimeSeconds)}`
                              : ''}
                            {` · ${nextPassPoints} pts`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Timeout Banner when pass is enabled */}
                  {isTimerActiveForTurn &&
                    turnStage === 'QUESTION' &&
                    timeLeft === 0 &&
                    canPassQuestion &&
                    nextPassPlayer && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm">
                        <span className="font-semibold text-rose-500">
                          Tempo esgotado para {activeResponder.name}! Deseja repassar ou ver a resposta?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handlePassQuestion}
                            className="cursor-pointer rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                          >
                            Repassar ({formatTimer(nextPassTimeSeconds)} · {nextPassPoints} pts)
                          </button>
                          <button
                            type="button"
                            onClick={() => resolveAnswer(null, true)}
                            className="cursor-pointer rounded-lg border border-rose-500/50 px-3.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20 whitespace-nowrap shrink-0"
                          >
                            Ver Resposta
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Main Question Prompt */}
                  {activeSlice?.specialType === 'challenge' ? (
                    <div className="mt-6 flex flex-col items-center justify-center py-4 sm:py-6">
                      <h3 className="sr-only">Desafio!</h3>
                      <div
                        aria-hidden="true"
                        className="animate-quake relative flex w-full max-w-xl items-center justify-center select-none"
                      >
                        <svg
                          viewBox="0 0 640 190"
                          className="h-auto w-full overflow-visible drop-shadow-[0_12px_22px_rgba(120,20,10,0.45)]"
                        >
                          <defs>
                            <linearGradient id="desafioGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="#fde047" />
                              <stop offset="38%" stopColor="#f59e0b" />
                              <stop offset="76%" stopColor="#ea580c" />
                              <stop offset="100%" stopColor="#991b1b" />
                            </linearGradient>
                            <linearGradient id="desafioFissure" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#1c0a05" />
                              <stop offset="50%" stopColor="#2b0d06" />
                              <stop offset="100%" stopColor="#0c0402" />
                            </linearGradient>
                            <clipPath id="desafioTextShape">
                              <text
                                x="320"
                                y="121"
                                textAnchor="middle"
                                fontFamily="Fraunces, Georgia, serif"
                                fontWeight="900"
                                fontSize="126"
                                letterSpacing="2"
                              >
                                Desafio!
                              </text>
                            </clipPath>
                            <clipPath id="desafioTopHalf">
                              <polygon points="0,0 640,0 640,86 580,96 520,76 462,98 402,74 342,96 286,78 228,100 172,76 112,96 52,82 0,94" />
                            </clipPath>
                            <clipPath id="desafioBottomHalf">
                              <polygon points="0,94 52,82 112,96 172,76 228,100 286,78 342,96 402,74 462,98 520,76 580,96 640,86 640,190 0,190" />
                            </clipPath>
                          </defs>

                          {/* Seismic fracture line beneath the word */}
                          <path
                            d="M52,154 L128,149 L166,161 L222,147 L286,164 L344,148 L412,163 L468,149 L526,159 L588,151"
                            fill="none"
                            stroke="url(#desafioFissure)"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.72"
                          />
                          <path
                            d="M166,161 L154,175 M286,164 L302,180 M412,163 L398,176 M468,149 L482,138"
                            fill="none"
                            stroke="#1c0a05"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            opacity="0.6"
                          />

                          {/* Extruded dark shadow behind word */}
                          <text
                            x="324"
                            y="128"
                            textAnchor="middle"
                            fontFamily="Fraunces, Georgia, serif"
                            fontWeight="900"
                            fontSize="126"
                            letterSpacing="2"
                            fill="#2d0804"
                            opacity="0.88"
                          >
                            Desafio!
                          </text>

                          {/* Upper seismic-shifted half of text */}
                          <g className="animate-quake-top" clipPath="url(#desafioTopHalf)">
                            <text
                              x="320"
                              y="121"
                              textAnchor="middle"
                              fontFamily="Fraunces, Georgia, serif"
                              fontWeight="900"
                              fontSize="126"
                              letterSpacing="2"
                              fill="url(#desafioGrad)"
                              stroke="#2d0804"
                              strokeWidth="7"
                              paintOrder="stroke fill"
                            >
                              Desafio!
                            </text>
                            {/* Upper jagged cracks clipped strictly inside the letters */}
                            <g clipPath="url(#desafioTextShape)">
                              <path
                                d="M108,30 L122,52 L114,68 L130,88 M168,46 L180,62 L172,78 M228,26 L216,49 L232,64 L220,96 M288,48 L298,66 L284,82 M340,22 L352,48 L338,66 L348,92 M392,48 L404,64 L394,80 M448,30 L438,54 L452,70 L444,96 M496,44 L506,62 L494,80 M554,24 L542,50 L558,66 L548,90"
                                fill="none"
                                stroke="#1c0a05"
                                strokeWidth="4.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M122,52 L139,47 M216,49 L198,57 M352,48 L370,42 M438,54 L420,46 M542,50 L558,44"
                                fill="none"
                                stroke="#fef08a"
                                strokeWidth="1.6"
                                opacity="0.75"
                              />
                            </g>
                          </g>

                          {/* Lower seismic-shifted half of text */}
                          <g className="animate-quake-bottom" clipPath="url(#desafioBottomHalf)">
                            <text
                              x="320"
                              y="121"
                              textAnchor="middle"
                              fontFamily="Fraunces, Georgia, serif"
                              fontWeight="900"
                              fontSize="126"
                              letterSpacing="2"
                              fill="url(#desafioGrad)"
                              stroke="#2d0804"
                              strokeWidth="7"
                              paintOrder="stroke fill"
                            >
                              Desafio!
                            </text>
                            {/* Lower jagged cracks clipped strictly inside the letters */}
                            <g clipPath="url(#desafioTextShape)">
                              <path
                                d="M130,84 L120,104 L132,126 M174,82 L184,104 L172,124 M220,88 L236,112 L222,130 M284,82 L296,108 L286,126 M348,84 L334,110 L350,129 M394,84 L406,106 L396,126 M444,88 L458,112 L446,128 M494,84 L508,108 L496,126 M548,86 L560,114 L548,131"
                                fill="none"
                                stroke="#1c0a05"
                                strokeWidth="4.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M236,112 L252,118 M334,110 L316,117 M458,112 L472,107 M120,104 L106,110"
                                fill="none"
                                stroke="#1c0a05"
                                strokeWidth="2.6"
                                strokeLinecap="round"
                              />
                            </g>
                          </g>

                          {/* Glowing fault line flashing right through the split inside the letters */}
                          <g clipPath="url(#desafioTextShape)">
                            <path
                              d="M18,93 L52,82 L112,96 L172,76 L228,100 L286,78 L342,96 L402,74 L462,98 L520,76 L580,96 L622,86"
                              fill="none"
                              stroke="#1c0a05"
                              strokeWidth="4.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              opacity="0.95"
                            />
                            <path
                              d="M36,89 L52,82 L112,96 L172,76 L228,100 L286,78 L342,96 L402,74 L462,98 L520,76 L580,96 L608,89"
                              fill="none"
                              stroke="#fef08a"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              opacity="0.78"
                            />
                          </g>

                          {/* Flying rock chips */}
                          <polygon
                            points="84,28 96,22 92,35"
                            fill="#9a3412"
                            stroke="#2d0804"
                            strokeWidth="1.5"
                            className="animate-quake-shard"
                          />
                          <polygon
                            points="278,24 291,18 286,32"
                            fill="#d97706"
                            stroke="#2d0804"
                            strokeWidth="1.5"
                            className="animate-quake-shard"
                            style={{ animationDelay: '0.2s' }}
                          />
                          <polygon
                            points="518,22 531,28 520,37"
                            fill="#b91c1c"
                            stroke="#2d0804"
                            strokeWidth="1.5"
                            className="animate-quake-shard"
                            style={{ animationDelay: '0.4s' }}
                          />
                          <polygon
                            points="586,130 600,124 594,140"
                            fill="#9a3412"
                            stroke="#2d0804"
                            strokeWidth="1.5"
                            className="animate-quake-shard"
                            style={{ animationDelay: '0.1s' }}
                          />
                          <polygon
                            points="142,144 152,139 148,151"
                            fill="#d97706"
                            stroke="#2d0804"
                            strokeWidth="1.5"
                            className="animate-quake-shard"
                            style={{ animationDelay: '0.35s' }}
                          />
                        </svg>
                      </div>
                    </div>
                  ) : activeSlice?.specialType === 'speak_verse' ? (
                    <div className="mt-6 space-y-2">
                      <h3 className="font-display text-2xl font-bold leading-snug sm:text-3xl">
                        Fale em voz alta um versículo qualquer do livro de{' '}
                        {settings.selectedBook}!
                      </h3>
                      {turnStage === 'QUESTION' && (
                        <p className={`text-sm leading-relaxed sm:text-base ${wallpaper.mutedTextClass}`}>
                          Sem limite de tempo — os oponentes escutam e clicam abaixo quando{' '}
                          <strong className={wallpaper.textClass}>{activeResponder.name}</strong>{' '}
                          recitar qualquer versículo de {settings.selectedBook}.
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <h3 className="mt-6 font-display text-2xl font-bold leading-snug sm:text-3xl">
                        {currentQuestion.text}
                      </h3>
                      {currentQuestion.kind === 'complete' && (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500">
                          <BookOpen className="h-3.5 w-3.5" />
                          Referência geral: {currentQuestion.reference}
                        </p>
                      )}
                    </>
                  )}

                  {/* Answer Options Grid */}
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {currentQuestion.options.map((opt, idx) => {
                      const isCorrectOpt = idx === currentQuestion.correctIndex;
                      const isPicked = selectedOption === idx;

                      let btnStyle = wallpaper.subtleCardClass;
                      if (turnStage === 'QUESTION') {
                        btnStyle +=
                          ' cursor-pointer hover:border-amber-400/70 hover:-translate-y-0.5 active:translate-y-0';
                      } else if (isCorrectOpt) {
                        btnStyle = wallpaper.isLight
                          ? 'border-2 border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-2 border-emerald-500 bg-emerald-500/20 text-emerald-100';
                      } else if (isPicked && !isCorrectOpt) {
                        btnStyle = wallpaper.isLight
                          ? 'border-2 border-rose-600 bg-rose-50 text-rose-950'
                          : 'border-2 border-rose-500 bg-rose-500/20 text-rose-100';
                      } else {
                        btnStyle += ' opacity-55';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={turnStage === 'FEEDBACK'}
                          onClick={() => resolveAnswer(idx, false)}
                          className={`flex min-h-[60px] items-center gap-3.5 rounded-2xl p-4 text-left text-sm font-medium transition-all duration-150 sm:text-base ${btnStyle}`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              turnStage === 'FEEDBACK' && isCorrectOpt
                                ? 'bg-emerald-500 text-white'
                                : turnStage === 'FEEDBACK' && isPicked && !isCorrectOpt
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-amber-500/20 text-amber-500'
                            }`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="flex-1 leading-snug">{opt}</span>
                          {turnStage === 'FEEDBACK' && isCorrectOpt && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                          )}
                          {turnStage === 'FEEDBACK' && isPicked && !isCorrectOpt && (
                            <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* FEEDBACK SECTION */}
                  {turnStage === 'FEEDBACK' && (
                    <div
                      className={`animate-panel-enter mt-7 border-t pt-6 ${wallpaper.borderClass}`}
                    >
                      {isAnswerCorrect ? (
                        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                          <div className="flex items-start gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-500">
                              <Sparkles className="h-7 w-7" />
                            </div>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-display text-2xl font-bold text-emerald-500">
                                  Resposta correta! ({activeResponder.name})
                                </h4>
                                <span className="font-mono text-base font-bold text-amber-500 tabular-nums">
                                  +{lastPointsEarned} pts
                                </span>
                              </div>
                              <p className={`text-sm leading-relaxed ${wallpaper.mutedTextClass}`}>
                                {currentQuestion.explanation}
                              </p>
                              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500">
                                <BookOpen className="h-3.5 w-3.5" />
                                {currentQuestion.reference}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleNextTurn}
                            className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                          >
                            Continuar
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-between">
                          <div className="shrink-0">
                            <ErrorGifCard seed={errorSeed} timedOut={timedOut} />
                          </div>

                          <div className="flex flex-1 flex-col gap-3 text-center md:text-left">
                            <h4 className="font-display text-2xl font-bold text-rose-500">
                              {timedOut
                                ? 'Tempo esgotado!'
                                : `Não foi dessa vez, ${activeResponder.name}!`}
                            </h4>
                            <p className="text-sm font-semibold">
                              Resposta certa:{' '}
                              <span className="text-emerald-500">
                                {OPTION_LETTERS[currentQuestion.correctIndex]} —{' '}
                                {currentQuestion.options[currentQuestion.correctIndex]}
                              </span>
                            </p>
                            <p className={`text-sm leading-relaxed ${wallpaper.mutedTextClass}`}>
                              {currentQuestion.explanation}
                            </p>
                            <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-500 md:justify-start">
                              <BookOpen className="h-3.5 w-3.5" />
                              {currentQuestion.reference}
                            </p>

                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={handleNextTurn}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                              >
                                Próxima Rodada
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
          </div>
        )}

        {/* ================= PHASE SUMMARY ================= */}
        {screen === 'PHASE_SUMMARY' && (
          <div className="animate-panel-enter mx-auto flex max-w-3xl flex-col items-center gap-6 py-6">
            <div className={`w-full rounded-3xl p-6 text-center sm:p-8 ${wallpaper.cardClass}`}>
              <p className={`text-xs font-medium ${wallpaper.mutedTextClass}`}>
                5 perguntas concluídas por participante
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                Fase {currentPhase} concluída!
              </h2>
              <p className={`mt-2 text-sm sm:text-base ${wallpaper.mutedTextClass}`}>
                Próxima fase: <strong className={wallpaper.textClass}>Fase {currentPhase + 1}</strong> · Nível{' '}
                <strong className="text-amber-500">{nextDifficulty.label}</strong> ({nextDifficulty.points} pts por acerto)
              </p>

              <div className="mt-6 space-y-2.5 text-left">
                {[...players]
                  .sort((a, b) => b.score - a.score)
                  .map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-xl px-4 py-3 ${wallpaper.subtleCardClass}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 font-semibold tabular-nums opacity-70">
                          {idx + 1}º
                        </span>
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        <div>
                          <p className="font-semibold">{p.name}</p>
                          <p className={`text-xs tabular-nums ${wallpaper.mutedTextClass}`}>
                            {p.correct} acertos · {p.wrong} erros
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-lg font-bold text-amber-500 tabular-nums">
                        {p.score} pts
                      </span>
                    </div>
                  ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleStartNextPhase}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-7 py-3.5 text-sm font-semibold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  Iniciar Fase {currentPhase + 1} ({nextDifficulty.label})
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleEndGameToPodium}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${wallpaper.subtleCardClass}`}
                >
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Ver Pódio Final
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= VICTORY PODIUM ================= */}
        {screen === 'PODIUM' && (
          <PodiumView
            players={players}
            phasesPlayed={currentPhase}
            modeLabel={modeLabel}
            wallpaper={wallpaper}
            soundEnabled={settings.soundEnabled}
            onPlayAgain={startNewGame}
            onOpenSettings={() => setSettingsOpen(true)}
            onGoHome={() => setScreen('TITLE_MENU')}
          />
        )}
      </main>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <ScoreboardModal
        open={scoreboardOpen}
        players={screen === 'TITLE_MENU' ? [] : players}
        currentPhase={currentPhase}
        difficultyLabel={currentDifficulty.label}
        lastMatch={lastMatch}
        onClose={() => setScoreboardOpen(false)}
      />

      {/* Inline Confirm End Dialog */}
      {confirmEndOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Encerrar partida"
          onClick={() => setConfirmEndOpen(false)}
        >
          <div
            className="animate-panel-enter w-full max-w-md rounded-2xl border border-white/15 bg-stone-900 p-6 text-stone-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-2xl font-bold text-white">
              Encerrar partida?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Você pode encerrar o jogo agora e ir diretamente para o pódio de vitória com a pontuação atual.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmEndOpen(false)}
                className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-stone-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                Continuar Jogando
              </button>
              <button
                type="button"
                onClick={handleEndGameToPodium}
                className="cursor-pointer rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                Ir para o Pódio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
