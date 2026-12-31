import { useCallback, useEffect, useRef, useState } from 'react';
import { WheelSlice } from '../types/game';
import { playWheelLand, playWheelTick } from '../utils/sound';

interface RouletteWheelProps {
  slices: WheelSlice[];
  soundEnabled: boolean;
  disabled?: boolean;
  focusLabel?: string;
  onSpinStart?: () => void;
  onResult: (slice: WheelSlice) => void;
}

const CX = 210;
const CY = 210;
const RADIUS = 184;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(startAngle: number, endAngle: number): string {
  const start = polarToCartesian(CX, CY, RADIUS, endAngle);
  const end = polarToCartesian(CX, CY, RADIUS, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    `M ${CX} ${CY}`,
    `L ${start.x} ${start.y}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArc} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

function splitLabelLines(text: string): string[] {
  if (text.length <= 11) return [text];
  const words = text.split(' ');
  if (words.length === 1) return [text];
  if (words.length === 2) return [words[0], words[1]];
  // Balanced two-line split for 3-word labels like "Verdade ou Mentira" / "Vale a Metade"
  if (words[1].length <= 2) {
    return [`${words[0]} ${words[1]}`, words.slice(2).join(' ')];
  }
  return [words[0], words.slice(1).join(' ')];
}

export function RouletteWheel({
  slices,
  soundEnabled,
  disabled = false,
  focusLabel,
  onSpinStart,
  onResult,
}: RouletteWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [flicking, setFlicking] = useState(false);
  const [landedIndex, setLandedIndex] = useState<number | null>(null);

  const rotationRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const lastSliceIdxRef = useRef(-1);

  const sliceAngle = 360 / slices.length;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  const spin = useCallback(() => {
    if (isSpinning || disabled || slices.length === 0) return;

    setLandedIndex(null);
    setIsSpinning(true);
    onSpinStart?.();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetSliceIdx = Math.floor(Math.random() * slices.length);

    if (prefersReducedMotion) {
      const quickAngle = (360 - (targetSliceIdx * sliceAngle + sliceAngle / 2)) % 360;
      rotationRef.current = quickAngle;
      setRotation(quickAngle);
      setLandedIndex(targetSliceIdx);
      setIsSpinning(false);
      playWheelLand(soundEnabled);
      finishTimerRef.current = window.setTimeout(() => {
        onResult(slices[targetSliceIdx]);
      }, 280);
      return;
    }

    const offsetInside = sliceAngle * (0.2 + Math.random() * 0.6);
    const desiredNormalized = (360 - (targetSliceIdx * sliceAngle + offsetInside) + 360) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const deltaToTarget = (desiredNormalized - currentMod + 360) % 360;

    const extraTurns = 5 + Math.floor(Math.random() * 3);
    const startAngle = rotationRef.current;
    const totalDelta = extraTurns * 360 + deltaToTarget;
    const duration = 3400 + Math.random() * 600;
    const startTime = performance.now();

    lastSliceIdxRef.current =
      Math.floor(((360 - currentMod + 360) % 360) / sliceAngle) % slices.length;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      const nextAngle = startAngle + totalDelta * eased;

      rotationRef.current = nextAngle;
      setRotation(nextAngle);

      const mod = ((nextAngle % 360) + 360) % 360;
      const norm = (360 - mod + 360) % 360;
      const currIdx = Math.floor(norm / sliceAngle) % slices.length;

      if (currIdx !== lastSliceIdxRef.current) {
        lastSliceIdxRef.current = currIdx;
        playWheelTick(soundEnabled);
        setFlicking(false);
        requestAnimationFrame(() => setFlicking(true));
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsSpinning(false);
        setFlicking(false);
        setLandedIndex(targetSliceIdx);
        playWheelLand(soundEnabled);
        finishTimerRef.current = window.setTimeout(() => {
          onResult(slices[targetSliceIdx]);
        }, 520);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [disabled, isSpinning, onResult, onSpinStart, sliceAngle, slices, soundEnabled]);

  const studs = Array.from({ length: 24 }, (_, i) => {
    const pos = polarToCartesian(CX, CY, 198, (360 / 24) * i);
    return { x: pos.x, y: pos.y, key: i };
  });

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative mx-auto aspect-square h-[min(76vh,90vw,700px)] w-[min(76vh,90vw,700px)] select-none">
        {/* Soft radiant glow behind wheel */}
        <div
          aria-hidden="true"
          className="absolute inset-6 rounded-full bg-amber-400/20 blur-3xl"
        />

        {/* Top Hinged Pointer Flapper */}
        <div
          className={`pointer-events-none absolute -top-3 left-1/2 z-20 origin-[50%_18%] -translate-x-1/2 sm:-top-4 ${
            flicking ? 'animate-pointer-flick' : ''
          }`}
        >
          <svg
            width="54"
            height="62"
            viewBox="0 0 42 48"
            className="h-12 w-10 drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)] sm:h-16 sm:w-14"
          >
            <path
              d="M21 46 L5 10 A16 16 0 0 1 37 10 Z"
              fill="#F59E0B"
              stroke="#451A03"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="21" cy="14" r="5" fill="#FEF3C7" stroke="#78350F" strokeWidth="2" />
          </svg>
        </div>

        {/* SVG Wheel */}
        <svg
          viewBox="0 0 420 420"
          role="img"
          aria-label="Roleta de categorias bíblicas"
          className="relative z-10 h-full w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
        >
          <circle cx={CX} cy={CY} r={208} fill="#3F210D" />
          <circle
            cx={CX}
            cy={CY}
            r={205}
            fill="none"
            stroke="#D97706"
            strokeWidth="4.5"
          />
          <circle cx={CX} cy={CY} r={189} fill="#261307" />

          {studs.map((s) => (
            <circle
              key={s.key}
              cx={s.x}
              cy={s.y}
              r={3.2}
              fill="#FDE68A"
              stroke="#78350F"
              strokeWidth="0.9"
            />
          ))}

          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
              willChange: 'transform',
            }}
          >
            {slices.map((slice, idx) => {
              const startAngle = idx * sliceAngle;
              const endAngle = (idx + 1) * sliceAngle;
              const midAngle = startAngle + sliceAngle / 2;
              const labelPos = polarToCartesian(CX, CY, 122, midAngle);
              const isWinner = landedIndex === idx;

              let textRot = midAngle - 90;
              if (midAngle > 180) {
                textRot = midAngle + 90;
              }

              return (
                <g key={slice.id}>
                  <path
                    d={buildSlicePath(startAngle, endAngle)}
                    fill={isWinner ? slice.color : idx % 2 === 0 ? slice.color : slice.darkColor}
                    stroke="#FEF3C7"
                    strokeOpacity={isWinner ? '0.96' : '0.5'}
                    strokeWidth={isWinner ? '4.5' : '1.8'}
                  />
                  <line
                    x1={CX}
                    y1={CY}
                    x2={polarToCartesian(CX, CY, RADIUS, startAngle).x}
                    y2={polarToCartesian(CX, CY, RADIUS, startAngle).y}
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                  <g
                    transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${textRot})`}
                  >
                    {(() => {
                      const lines = splitLabelLines(slice.shortLabel);
                      const fontSize =
                        lines.length > 1
                          ? slices.length >= 7
                            ? '11.5'
                            : '12.5'
                          : slices.length >= 7
                            ? '13.5'
                            : '15';
                      return (
                        <text
                          x="0"
                          y="0"
                          fill="#FFFFFF"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={fontSize}
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                          style={{
                            textShadow: '0 1.5px 4px rgba(0,0,0,0.52)',
                          }}
                        >
                          {lines.length === 1 ? (
                            lines[0]
                          ) : (
                            <>
                              <tspan x="0" dy="-0.55em">
                                {lines[0]}
                              </tspan>
                              <tspan x="0" dy="1.15em">
                                {lines[1]}
                              </tspan>
                            </>
                          )}
                        </text>
                      );
                    })()}
                  </g>
                </g>
              );
            })}

            <circle
              cx={CX}
              cy={CY}
              r={54}
              fill="#451A03"
              stroke="#FCD34D"
              strokeWidth="3.5"
            />
          </g>
        </svg>

        {/* Sole Spin Button in the Center of the Roulette */}
        <button
          type="button"
          onClick={spin}
          disabled={isSpinning || disabled}
          aria-label="Girar roleta"
          className="absolute top-1/2 left-1/2 z-20 flex h-[23%] w-[23%] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-full border-4 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-stone-950 shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-85"
        >
          <span className="font-display text-lg font-bold tracking-tight sm:text-2xl">
            {isSpinning ? 'Girando' : 'Girar'}
          </span>
        </button>
      </div>

      {focusLabel && (
        <p className="text-center text-xs font-medium opacity-80">{focusLabel}</p>
      )}
    </div>
  );
}
