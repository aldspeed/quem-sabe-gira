import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Forward,
  Palette,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_BOOKS_META,
  CATEGORIES,
  CHARACTERS_LIST,
  DIFFICULTIES,
  PLAYER_COLORS,
} from '../data/metadata';
import {
  countQuestionsByBook,
  countQuestionsByCategory,
  countQuestionsByCharacter,
} from '../data/questions';
import { WALLPAPERS } from '../data/wallpapers';
import {
  BookId,
  CategoryId,
  CharacterId,
  Difficulty,
  GameSettings,
  SelectionMode,
} from '../types/game';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

type SettingsTab = 'participantes' | 'categorias' | 'dificuldade' | 'aparencia';

const TIMER_OPTIONS = [
  { id: 'off', label: 'Sem limite', enabled: false, seconds: 30 },
  { id: '30', label: '30 segundos', enabled: true, seconds: 30 },
  { id: '60', label: '1 minuto', enabled: true, seconds: 60 },
  { id: '120', label: '2 minutos', enabled: true, seconds: 120 },
] as const;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function SettingsModal({
  open,
  settings,
  onChange,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('participantes');
  const [bookSearch, setBookSearch] = useState('');
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'AT' | 'NT'>('ALL');
  const [characterSearch, setCharacterSearch] = useState('');

  const filteredBooks = useMemo(() => {
    const query = normalizeText(bookSearch.trim());
    return ALL_BOOKS_META.filter((item) => {
      if (testamentFilter !== 'ALL' && item.testament !== testamentFilter) return false;
      if (!query) return true;
      return normalizeText(item.name).includes(query);
    });
  }, [bookSearch, testamentFilter]);

  const filteredCharacters = useMemo(() => {
    const query = normalizeText(characterSearch.trim());
    if (!query) return CHARACTERS_LIST;
    return CHARACTERS_LIST.filter((char) => normalizeText(char).includes(query));
  }, [characterSearch]);

  if (!open) return null;

  const updateSettings = (partial: Partial<GameSettings>) => {
    onChange({ ...settings, ...partial });
  };

  const handlePlayerName = (id: string, name: string) => {
    updateSettings({
      players: settings.players.map((p) => (p.id === id ? { ...p, name } : p)),
    });
  };

  const handlePlayerColor = (id: string, color: string) => {
    updateSettings({
      players: settings.players.map((p) => (p.id === id ? { ...p, color } : p)),
    });
  };

  const addPlayer = () => {
    if (settings.players.length >= 6) return;
    const nextIdx = settings.players.length;
    updateSettings({
      players: [
        ...settings.players,
        {
          id: `player-${Date.now()}-${nextIdx}`,
          name: `Jogador ${nextIdx + 1}`,
          color: PLAYER_COLORS[nextIdx % PLAYER_COLORS.length],
        },
      ],
    });
  };

  const removePlayer = (id: string) => {
    if (settings.players.length <= 1) return;
    updateSettings({
      players: settings.players.filter((p) => p.id !== id),
    });
  };

  const toggleCategory = (catId: CategoryId) => {
    const exists = settings.selectedCategories.includes(catId);
    if (exists && settings.selectedCategories.length <= 1) return;
    updateSettings({
      selectedCategories: exists
        ? settings.selectedCategories.filter((c) => c !== catId)
        : [...settings.selectedCategories, catId],
    });
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof Users }> = [
    { id: 'participantes', label: 'Participantes', icon: Users },
    { id: 'categorias', label: 'Categorias', icon: BookOpen },
    { id: 'dificuldade', label: 'Dificuldade e Tempo', icon: SlidersHorizontal },
    { id: 'aparencia', label: 'Papel de Parede', icon: Palette },
  ];

  const activeTimerId = !settings.timerEnabled
    ? 'off'
    : settings.timerSeconds === 120
      ? '120'
      : settings.timerSeconds === 60
        ? '60'
        : '30';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações do jogo"
      onClick={onClose}
    >
      <div
        className="animate-panel-enter flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200/20 bg-stone-900 text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-50">
              Configurações
            </h2>
            <p className="text-xs text-stone-400">
              Personalize participantes, busca por livro ou personagem, tempo, repasse e desenhos bíblicos de fundo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-stone-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-stone-950/50 px-6 py-2.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* TAB 1: PARTICIPANTES */}
          {activeTab === 'participantes' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-stone-100">
                    Participantes ({settings.players.length}/6)
                  </h3>
                  <p className="text-xs text-stone-400">
                    Cada participante responde a 5 perguntas por fase.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addPlayer}
                  disabled={settings.players.length >= 6}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </div>

              <div className="space-y-3">
                {settings.players.map((player, index) => (
                  <div
                    key={player.id}
                    className="flex flex-col gap-3 rounded-xl border border-white/10 bg-stone-950/55 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-1 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: player.color }}
                      >
                        {index + 1}
                      </span>
                      <input
                        type="text"
                        value={player.name}
                        maxLength={20}
                        aria-label={`Nome do participante ${index + 1}`}
                        onChange={(e) => handlePlayerName(player.id, e.target.value)}
                        placeholder={`Jogador ${index + 1}`}
                        className="w-full rounded-lg border border-white/12 bg-stone-900 px-3 py-2 text-sm text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <div className="flex items-center gap-1.5">
                        {PLAYER_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-label="Escolher cor do jogador"
                            onClick={() => handlePlayerColor(player.id, color)}
                            className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                              player.color === color
                                ? 'border-white scale-110'
                                : 'border-transparent opacity-70'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => removePlayer(player.id)}
                        disabled={settings.players.length <= 1}
                        aria-label={`Remover ${player.name}`}
                        className="ml-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-25"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: CATEGORIAS / LIVRO / PERSONAGEM */}
          {activeTab === 'categorias' && (
            <div className="space-y-6">
              {/* Selection mode segmented switch */}
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-stone-100">
                  Modo de Perguntas
                </h3>
                <div className="grid grid-cols-1 gap-2 rounded-xl bg-stone-950/70 p-1.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'categories', label: 'Por Categorias' },
                      { id: 'book', label: 'Somente 1 Livro' },
                      { id: 'character', label: 'Somente 1 Personagem' },
                    ] as Array<{ id: SelectionMode; label: string }>
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateSettings({ selectionMode: mode.id })}
                      className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        settings.selectionMode === mode.id
                          ? 'bg-amber-500 text-stone-950'
                          : 'text-stone-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {settings.selectionMode === 'categories' && (
                <div className="space-y-3">
                  <p className="text-xs text-stone-400">
                    Escolha ao menos uma categoria. A roleta se ajusta automaticamente às cores selecionadas.
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {CATEGORIES.map((cat) => {
                      const active = settings.selectedCategories.includes(cat.id);
                      const count = countQuestionsByCategory(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-white/30 bg-stone-800/90'
                              : 'border-white/10 bg-stone-950/40 opacity-60 hover:opacity-90'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                {cat.label}
                              </p>
                              <p className="text-xs text-stone-400 tabular-nums">
                                {count} perguntas
                              </p>
                            </div>
                          </div>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                              active
                                ? 'border-amber-400 bg-amber-500 text-stone-950'
                                : 'border-white/20'
                            }`}
                          >
                            {active && <Check className="h-4 w-4" strokeWidth={2.5} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {settings.selectionMode === 'book' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={bookSearch}
                      onChange={(e) => setBookSearch(e.target.value)}
                      placeholder="Procurar livro pelo nome (ex.: Salmos, Rute, Romanos)..."
                      aria-label="Procurar livro bíblico"
                      className="w-full rounded-xl border border-white/15 bg-stone-950/70 py-2.5 pr-10 pl-10 text-sm text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none"
                    />
                    {bookSearch && (
                      <button
                        type="button"
                        onClick={() => setBookSearch('')}
                        aria-label="Limpar busca"
                        className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-stone-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* AT / NT Filter Segmented Control */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 rounded-lg bg-stone-950/70 p-1">
                      {(
                        [
                          { id: 'ALL', label: 'Todos (66)' },
                          { id: 'AT', label: 'Antigo Test. (39)' },
                          { id: 'NT', label: 'Novo Test. (27)' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setTestamentFilter(tab.id)}
                          className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            testamentFilter === tab.id
                              ? 'bg-amber-500 text-stone-950'
                              : 'text-stone-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-stone-400 tabular-nums">
                      {filteredBooks.length} livro(s)
                    </p>
                  </div>

                  {filteredBooks.length > 0 ? (
                    <div className="grid max-h-[300px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                      {filteredBooks.map((item) => {
                        const book: BookId = item.name;
                        const active = settings.selectedBook === book;
                        const count = countQuestionsByBook(book);
                        return (
                          <button
                            key={book}
                            type="button"
                            onClick={() => updateSettings({ selectedBook: book })}
                            className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                              active
                                ? 'border-amber-400 bg-amber-500/18 text-white'
                                : 'border-white/10 bg-stone-950/50 text-stone-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold text-amber-400/90">
                                {item.testament}
                              </span>
                              {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                            </div>
                            <span className="text-sm font-semibold leading-tight">{book}</span>
                            <span className="text-xs text-stone-400 tabular-nums">
                              {count} {count === 1 ? 'pergunta' : 'perguntas'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-stone-950/40 px-4 py-8 text-center text-sm text-stone-400">
                      Nenhum livro encontrado para "{bookSearch}".
                    </div>
                  )}
                </div>
              )}

              {settings.selectionMode === 'character' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={characterSearch}
                      onChange={(e) => setCharacterSearch(e.target.value)}
                      placeholder="Procurar personagem pelo nome (ex.: Davi, Moisés, Ester)..."
                      aria-label="Procurar personagem bíblico"
                      className="w-full rounded-xl border border-white/15 bg-stone-950/70 py-2.5 pr-10 pl-10 text-sm text-white placeholder-stone-500 focus:border-emerald-400 focus:outline-none"
                    />
                    {characterSearch && (
                      <button
                        type="button"
                        onClick={() => setCharacterSearch('')}
                        aria-label="Limpar busca"
                        className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-stone-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-stone-400">
                    Todas as perguntas serão sobre o personagem escolhido ·{' '}
                    <span className="tabular-nums">{filteredCharacters.length} personagem(ns)</span>
                  </p>

                  {filteredCharacters.length > 0 ? (
                    <div className="grid max-h-[300px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                      {filteredCharacters.map((char: CharacterId) => {
                        const active = settings.selectedCharacter === char;
                        const count = countQuestionsByCharacter(char);
                        return (
                          <button
                            key={char}
                            type="button"
                            onClick={() => updateSettings({ selectedCharacter: char })}
                            className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                              active
                                ? 'border-emerald-400 bg-emerald-500/18 text-white'
                                : 'border-white/10 bg-stone-950/50 text-stone-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <User className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                            </div>
                            <span className="text-sm font-semibold leading-tight">{char}</span>
                            <span className="text-xs text-stone-400 tabular-nums">
                              {count} {count === 1 ? 'pergunta' : 'perguntas'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-stone-950/40 px-4 py-8 text-center text-sm text-stone-400">
                      Nenhum personagem encontrado para "{characterSearch}".
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DIFICULDADE, TEMPO E REPASSE */}
          {activeTab === 'dificuldade' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div>
                  <h3 className="text-base font-semibold text-stone-100">
                    Nível Inicial
                  </h3>
                  <p className="text-xs text-stone-400">
                    A cada nova fase (após 5 perguntas por participante), o nível sobe automaticamente.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {DIFFICULTIES.map((diff) => {
                    const active = settings.startingDifficulty === diff.id;
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() =>
                          updateSettings({ startingDifficulty: diff.id as Difficulty })
                        }
                        className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-left transition-all ${
                          active
                            ? 'border-amber-400 bg-amber-500/16 text-white'
                            : 'border-white/10 bg-stone-950/50 text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-semibold">{diff.label}</span>
                          <span className="text-xs font-medium text-amber-300 tabular-nums">
                            {diff.points} pts
                          </span>
                        </div>
                        <p className="text-xs text-stone-400">{diff.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tempo de Resposta */}
              <div className="space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <div>
                    <h3 className="text-base font-semibold text-stone-100">
                      Tempo de Resposta
                    </h3>
                    <p className="text-xs text-stone-400">
                      Escolha o tempo máximo para responder cada pergunta.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-950/70 p-1.5 sm:grid-cols-4">
                  {TIMER_OPTIONS.map((opt) => {
                    const active = activeTimerId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            timerEnabled: opt.enabled,
                            timerSeconds: opt.seconds,
                          })
                        }
                        className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-amber-500 text-stone-950'
                            : 'text-stone-300 hover:bg-white/8 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Repasse e Som */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ allowPassToNext: !settings.allowPassToNext })
                  }
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                    settings.allowPassToNext
                      ? 'border-amber-400/50 bg-amber-500/12'
                      : 'border-white/10 bg-stone-950/55 hover:bg-stone-950'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Forward
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        settings.allowPassToNext ? 'text-amber-400' : 'text-stone-500'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Repassar Pergunta
                      </p>
                      <p className="text-xs text-stone-400">
                        Passa ao próximo jogador com metade do tempo e metade dos pontos.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber-400 shrink-0">
                    {settings.allowPassToNext ? 'Ativo' : 'Desativado'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-stone-950/55 px-4 py-3.5 text-left transition-colors hover:bg-stone-950"
                >
                  <div className="flex items-center gap-3">
                    {settings.soundEnabled ? (
                      <Volume2 className="h-5 w-5 text-amber-400" />
                    ) : (
                      <VolumeX className="h-5 w-5 text-stone-500" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-white">Efeitos Sonoros</p>
                      <p className="text-xs text-stone-400">
                        {settings.soundEnabled ? 'Ativados' : 'Desativados'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber-400 shrink-0">
                    {settings.soundEnabled ? 'Ligado' : 'Mudo'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: PAPEL DE PAREDE (DESENHOS BÍBLICOS) */}
          {activeTab === 'aparencia' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-stone-100">
                  Papéis de Parede Bíblicos
                </h3>
                <p className="text-xs text-stone-400">
                  Ilustrações bíblicas em aquarela e traço clássico. A troca é aplicada imediatamente.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {WALLPAPERS.map((wp) => {
                  const active = settings.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => updateSettings({ wallpaperId: wp.id })}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all ${
                        active
                          ? 'border-amber-400 ring-2 ring-amber-400/50'
                          : 'border-white/12 hover:border-white/30'
                      }`}
                    >
                      <div
                        className="relative h-28 w-full overflow-hidden"
                        style={{ background: wp.cssBackground }}
                      >
                        {wp.imageUrl && (
                          <img
                            src={wp.imageUrl}
                            alt={wp.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        {active && (
                          <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-stone-950 shadow">
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 bg-stone-950/75 p-3">
                        <p className="text-sm font-semibold text-white">{wp.name}</p>
                        <p className="mt-0.5 text-xs text-stone-400">{wp.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-white/10 bg-stone-950/50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            Salvar e Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
