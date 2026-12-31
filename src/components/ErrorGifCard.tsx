import { useState } from 'react';
import { HelpCircle, RotateCcw } from 'lucide-react';

interface ErrorGifCardProps {
  seed: number;
  timedOut?: boolean;
}

const REACTION_FRAMES = [
  {
    src: '/src/assets/images/error_reaction_facepalm_1798731588721.jpg',
    alt: 'Reação divertida de erro com mão na testa',
    caption: 'Ops! Escorregou no pergaminho!',
    animationClass: 'animate-gif-wobble',
    tint: 'from-amber-100 to-orange-100',
  },
  {
    src: '/src/assets/images/error_reaction_oops_1798731588804.jpg',
    alt: 'Coruja sábia surpresa com óculos tortos',
    caption: 'Eita! Essa pegou de surpresa!',
    animationClass: 'animate-gif-bounce',
    tint: 'from-rose-100 to-amber-100',
  },
  {
    src: '/src/assets/images/error_reaction_facepalm_1798731588721.jpg',
    alt: 'Reação cômica de quase acerto',
    caption: 'Quase lá! Na próxima vai!',
    animationClass: 'animate-gif-bounce',
    tint: 'from-stone-100 to-amber-100',
  },
  {
    src: '/src/assets/images/error_reaction_oops_1798731588804.jpg',
    alt: 'Coruja espantada lendo o rolo',
    caption: 'Hora de revisar esse capítulo!',
    animationClass: 'animate-gif-wobble',
    tint: 'from-amber-50 to-rose-100',
  },
];

export function ErrorGifCard({ seed, timedOut = false }: ErrorGifCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const frame = REACTION_FRAMES[Math.abs(seed) % REACTION_FRAMES.length];

  return (
    <div className="relative mx-auto w-full max-w-[230px] overflow-hidden rounded-2xl border-2 border-rose-500/35 bg-gradient-to-br p-2 shadow-lg shadow-rose-950/20">
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br ${frame.tint}`}
      >
        {!imgFailed ? (
          <img
            src={frame.src}
            alt={frame.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover ${frame.animationClass}`}
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center gap-2 text-rose-700 ${frame.animationClass}`}
          >
            <HelpCircle className="h-14 w-14" strokeWidth={1.8} />
            <span className="text-sm font-semibold">Ops!</span>
          </div>
        )}

        {/* Comic floating animated elements mimicking a looping reaction GIF */}
        <span
          aria-hidden="true"
          className="animate-gif-float-1 pointer-events-none absolute top-3 left-3 text-xl font-bold text-rose-600 drop-shadow-sm"
        >
          ?
        </span>
        <span
          aria-hidden="true"
          className="animate-gif-float-2 pointer-events-none absolute top-5 right-3 text-lg font-bold text-amber-600 drop-shadow-sm"
        >
          !
        </span>
        <span
          aria-hidden="true"
          className="animate-gif-float-3 pointer-events-none absolute bottom-10 right-4 text-base font-bold text-sky-600 drop-shadow-sm"
        >
          ?
        </span>

        {/* Subtle GIF loop badge */}
        <div className="absolute top-2 right-2 flex items-center gap-1 rounded-md bg-stone-950/75 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">
          <RotateCcw className="h-2.5 w-2.5" />
          GIF
        </div>

        {/* Reaction caption bar */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/88 via-stone-950/65 to-transparent px-3 pt-5 pb-2.5 text-center">
          <p className="text-xs font-semibold leading-snug text-white">
            {timedOut ? 'O tempo acabou!' : frame.caption}
          </p>
        </div>

        {/* Looping progress bar along bottom edge */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
          <div className="animate-gif-progress h-full w-full bg-rose-400" />
        </div>
      </div>
    </div>
  );
}
