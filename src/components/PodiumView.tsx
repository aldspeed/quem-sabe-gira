import { useEffect } from 'react';
import { Crown, Home, RotateCcw, Settings, Trophy } from 'lucide-react';
import { Player, WallpaperOption } from '../types/game';
import { playPodiumFanfare } from '../utils/sound';

interface PodiumViewProps {
  players: Player[];
  phasesPlayed: number;
  modeLabel: string;
  wallpaper: WallpaperOption;
  soundEnabled: boolean;
  onPlayAgain: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export function PodiumView({
  players,
  phasesPlayed,
  modeLabel,
  wallpaper,
  soundEnabled,
  onPlayAgain,
  onOpenSettings,
  onGoHome,
}: PodiumViewProps) {
  useEffect(() => {
    playPodiumFanfare(soundEnabled);
  }, [soundEnabled]);

  const ranked = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correct !== a.correct) return b.correct - a.correct;
    return a.wrong - b.wrong;
  });

  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const rest = ranked.slice(3);

  const totalAnswered = players.reduce((s, p) => s + p.correct + p.wrong, 0);
  const totalCorrect = players.reduce((s, p) => s + p.correct, 0);
  const topStreak = Math.max(0, ...players.map((p) => p.bestStreak));

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="text-center">
        <p className={`text-xs font-medium tracking-wide ${wallpaper.mutedTextClass}`}>
          {modeLabel} · {phasesPlayed} {phasesPlayed === 1 ? 'fase concluída' : 'fases concluídas'}
        </p>
        <h1 className={`mt-2 font-display text-4xl font-bold sm:text-5xl ${wallpaper.textClass}`}>
          Pódio de Vitória
        </h1>
        {first && (
          <p className={`mt-2 text-base sm:text-lg ${wallpaper.mutedTextClass}`}>
            Parabéns, <strong className={wallpaper.textClass}>{first.name}</strong>! Campeão com{' '}
            <span className="font-semibold text-amber-500 tabular-nums">{first.score} pontos</span>.
          </p>
        )}
      </div>

      {/* Podium Pedestals */}
      <div
        className={`flex w-full max-w-3xl items-end justify-center gap-3 sm:gap-6 ${
          ranked.length === 1 ? 'max-w-sm' : ''
        }`}
      >
        {/* 2nd Place (Silver - Left) */}
        {second && (
          <div className="animate-podium-rise-2 flex w-1/3 flex-col items-center">
            <div className="mb-3 flex flex-col items-center text-center">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-300 text-lg font-bold text-white shadow-lg sm:h-14 sm:w-14"
                style={{ backgroundColor: second.color }}
              >
                {second.name.charAt(0).toUpperCase()}
              </span>
              <span className={`mt-2 max-w-[130px] truncate text-sm font-bold sm:text-base ${wallpaper.textClass}`}>
                {second.name}
              </span>
              <span className="font-mono text-sm font-semibold text-slate-400 tabular-nums">
                {second.score} pts
              </span>
            </div>
            <div className="flex h-32 w-full flex-col items-center justify-start rounded-t-2xl border border-slate-300/40 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 pt-4 text-slate-950 shadow-xl sm:h-40">
              <span className="font-display text-3xl font-bold tabular-nums sm:text-4xl">2º</span>
              <span className="mt-1 text-xs font-semibold opacity-80">Prata</span>
              <span className="mt-auto pb-3 text-xs font-medium opacity-80 tabular-nums">
                {second.correct} acertos
              </span>
            </div>
          </div>
        )}

        {/* 1st Place (Gold - Center Elevated) */}
        {first && (
          <div
            className={`animate-podium-rise-1 flex flex-col items-center ${
              ranked.length === 1 ? 'w-full' : 'w-1/3'
            }`}
          >
            <div className="mb-3 flex flex-col items-center text-center">
              <Crown className="mb-1 h-8 w-8 text-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.6)]" />
              <span
                className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-300 text-2xl font-bold text-white shadow-xl sm:h-20 sm:w-20"
                style={{ backgroundColor: first.color }}
              >
                {first.name.charAt(0).toUpperCase()}
              </span>
              <span className={`mt-2 max-w-[150px] truncate text-base font-bold sm:text-lg ${wallpaper.textClass}`}>
                {first.name}
              </span>
              <span className="font-mono text-base font-bold text-amber-400 tabular-nums">
                {first.score} pts
              </span>
            </div>
            <div className="flex h-44 w-full flex-col items-center justify-start rounded-t-2xl border border-amber-200/60 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 pt-5 text-amber-950 shadow-2xl sm:h-52">
              <span className="font-display text-4xl font-bold tabular-nums sm:text-5xl">1º</span>
              <span className="mt-1 text-xs font-bold uppercase tracking-wider opacity-85">
                Campeão
              </span>
              <span className="mt-auto pb-4 text-xs font-semibold opacity-85 tabular-nums">
                {first.correct} acertos
              </span>
            </div>
          </div>
        )}

        {/* 3rd Place (Bronze - Right) */}
        {third && (
          <div className="animate-podium-rise-3 flex w-1/3 flex-col items-center">
            <div className="mb-3 flex flex-col items-center text-center">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-orange-300 text-base font-bold text-white shadow-lg sm:h-13 sm:w-13"
                style={{ backgroundColor: third.color }}
              >
                {third.name.charAt(0).toUpperCase()}
              </span>
              <span className={`mt-2 max-w-[130px] truncate text-sm font-bold sm:text-base ${wallpaper.textClass}`}>
                {third.name}
              </span>
              <span className="font-mono text-sm font-semibold text-orange-400 tabular-nums">
                {third.score} pts
              </span>
            </div>
            <div className="flex h-24 w-full flex-col items-center justify-start rounded-t-2xl border border-orange-300/40 bg-gradient-to-b from-orange-300 via-orange-500 to-amber-800 pt-3 text-orange-950 shadow-xl sm:h-32">
              <span className="font-display text-3xl font-bold tabular-nums sm:text-4xl">3º</span>
              <span className="mt-1 text-xs font-semibold opacity-80">Bronze</span>
              <span className="mt-auto pb-2.5 text-xs font-medium opacity-85 tabular-nums">
                {third.correct} acertos
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Summary & Full Ranking Card */}
      <div className={`w-full max-w-3xl rounded-2xl p-5 sm:p-6 ${wallpaper.cardClass}`}>
        <div className={`grid grid-cols-3 gap-4 border-b pb-5 text-center ${wallpaper.borderClass}`}>
          <div>
            <p className={`text-xs ${wallpaper.mutedTextClass}`}>Perguntas</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{totalAnswered}</p>
          </div>
          <div>
            <p className={`text-xs ${wallpaper.mutedTextClass}`}>Acertos Totais</p>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-500 tabular-nums">
              {totalCorrect}
            </p>
          </div>
          <div>
            <p className={`text-xs ${wallpaper.mutedTextClass}`}>Maior Sequência</p>
            <p className="mt-1 font-mono text-xl font-semibold text-amber-500 tabular-nums">
              {topStreak}
            </p>
          </div>
        </div>

        {/* Full Standings Table */}
        <div className="mt-5 overflow-x-auto">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>Classificação Geral{rest.length > 0 ? ` (${ranked.length} participantes)` : ''}</span>
          </div>
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <thead>
              <tr className={`border-b text-xs ${wallpaper.borderClass} ${wallpaper.mutedTextClass}`}>
                <th className="pb-2.5 pr-3">Posição</th>
                <th className="pb-2.5 pr-3">Participante</th>
                <th className="pb-2.5 px-2 text-right">Acertos</th>
                <th className="pb-2.5 px-2 text-right">Erros</th>
                <th className="pb-2.5 px-2 text-right">Precisão</th>
                <th className="pb-2.5 pl-3 text-right">Pontos</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${wallpaper.borderClass}`}>
              {ranked.map((p, idx) => {
                const total = p.correct + p.wrong;
                const pct = total > 0 ? Math.round((p.correct / total) * 100) : 0;
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-3 font-semibold tabular-nums">{idx + 1}º</td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="font-semibold">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-emerald-500 tabular-nums">
                      {p.correct}
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-rose-500 tabular-nums">
                      {p.wrong}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">{pct}%</td>
                    <td className="py-3 pl-3 text-right font-mono text-base font-semibold text-amber-500 tabular-nums">
                      {p.score}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          Jogar Novamente
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${wallpaper.subtleCardClass}`}
        >
          <Settings className="h-4 w-4" />
          Configurações
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${wallpaper.subtleCardClass}`}
        >
          <Home className="h-4 w-4" />
          Voltar ao Início
        </button>
      </div>
    </div>
  );
}
