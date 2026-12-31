import { Trophy, X } from 'lucide-react';
import { QUESTIONS_PER_PHASE_PER_PLAYER } from '../data/metadata';
import { LastMatchSummary, Player } from '../types/game';

interface ScoreboardModalProps {
  open: boolean;
  players: Player[];
  currentPhase: number;
  difficultyLabel: string;
  lastMatch?: LastMatchSummary | null;
  onClose: () => void;
}

export function ScoreboardModal({
  open,
  players,
  currentPhase,
  difficultyLabel,
  lastMatch,
  onClose,
}: ScoreboardModalProps) {
  if (!open) return null;

  const hasActivePlayers = players.length > 0;
  const sortedPlayers = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.correct - a.correct;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Placar de pontuação"
      onClick={onClose}
    >
      <div
        className="animate-panel-enter flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-200/20 bg-stone-900 text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-2xl font-bold text-stone-50">
                Placar
              </h2>
              <p className="text-xs text-stone-400">
                {hasActivePlayers
                  ? `Fase ${currentPhase} · Nível ${difficultyLabel}`
                  : lastMatch
                    ? `Última partida · ${lastMatch.modeLabel} · ${lastMatch.phasesPlayed} fase(s)`
                    : 'Nenhuma partida em andamento'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar placar"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {hasActivePlayers ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-medium text-stone-400">
                    <th className="pb-3 pr-3">#</th>
                    <th className="pb-3 pr-3">Participante</th>
                    <th className="pb-3 px-2 text-right">Fase</th>
                    <th className="pb-3 px-2 text-right">Acertos</th>
                    <th className="pb-3 px-2 text-right">Erros</th>
                    <th className="pb-3 px-2 text-right">Seq.</th>
                    <th className="pb-3 pl-3 text-right">Pontos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {sortedPlayers.map((p, idx) => (
                    <tr key={p.id} className="transition-colors hover:bg-white/4">
                      <td className="py-3.5 pr-3 font-semibold text-stone-400 tabular-nums">
                        {idx + 1}º
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="font-semibold text-white">{p.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-right text-stone-300 tabular-nums">
                        {p.phaseAnswered}/{QUESTIONS_PER_PHASE_PER_PLAYER}
                      </td>
                      <td className="py-3.5 px-2 text-right font-medium text-emerald-400 tabular-nums">
                        {p.correct}
                      </td>
                      <td className="py-3.5 px-2 text-right font-medium text-rose-400 tabular-nums">
                        {p.wrong}
                      </td>
                      <td className="py-3.5 px-2 text-right text-amber-300 tabular-nums">
                        {p.streak}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono text-base font-semibold text-amber-400 tabular-nums">
                        {p.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : lastMatch && lastMatch.players.length > 0 ? (
            <div className="space-y-3">
              {lastMatch.players.map((p, idx) => (
                <div
                  key={`${p.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-stone-950/55 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-sm font-semibold text-stone-400 tabular-nums">
                      {idx + 1}º
                    </span>
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <div>
                      <p className="font-semibold text-white">{p.name}</p>
                      <p className="text-xs text-stone-400 tabular-nums">
                        {p.correct} acertos · {p.wrong} erros
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-base font-semibold text-amber-400 tabular-nums">
                    {p.score} pts
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-stone-400">
              <p className="text-sm">
                Inicie uma partida para acompanhar a pontuação de todos os participantes.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-white/10 bg-stone-950/50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
