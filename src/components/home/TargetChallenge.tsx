import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { HomeContent } from '@/lib/homeContent';
import {
  BLACK_RADIUS,
  BULLET_RADIUS,
  SHOTS_IN_SERIES,
  ringRadius,
  scoreShot,
  seriesTotal,
  sightAt,
} from '@/lib/targetShot';

interface Shot {
  x: number;
  y: number;
  score: number;
}

const RECOIL_MS = 450;
const START = sightAt(0);
const RINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NUMBERED = [4, 5, 6, 7, 8];

function resultLine(total: number, best: HomeContent['bestSeries']): string {
  if (!best) return 'That is one series. A prone match has six.';
  if (total > best.score) return `You beat ${best.name}'s ${best.score.toFixed(1)}. Now try it at 50 metres.`;
  return `${best.name} shot ${best.score.toFixed(1)} in a real match.`;
}

export default function TargetChallenge({ best }: { best: HomeContent['bestSeries'] }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const frameRef = useRef<HTMLDivElement>(null);
  const sightRef = useRef<SVGGElement>(null);
  const position = useRef(START);
  const clock = useRef(0);
  const firedAt = useRef(-Infinity);
  const [reducedMotion, setReducedMotion] = useState(false);

  const finished = shots.length === SHOTS_IN_SERIES;
  const started = shots.length > 0;
  const last = shots[shots.length - 1];
  const total = seriesTotal(shots.map((s) => s.score));

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (query) setReducedMotion(query.matches);
  }, []);

  // The sight only moves while it can be seen, and never after the series is over.
  // Visitors who ask for less motion see it still until they choose to take a shot.
  const moving = !finished && (!reducedMotion || started);
  useEffect(() => {
    const frame = frameRef.current;
    if (!moving || !frame || typeof IntersectionObserver === 'undefined') return;

    let request = 0;
    let previous = 0;
    const tick = (now: number) => {
      if (previous) clock.current += Math.min(now - previous, 50) / 1000;
      previous = now;
      const { x, y } = sightAt(clock.current);
      const sinceShot = now - firedAt.current;
      const kick = sinceShot < RECOIL_MS ? 16 * (1 - sinceShot / RECOIL_MS) ** 2 : 0;
      position.current = { x, y };
      sightRef.current?.setAttribute('transform', `translate(${x} ${y - kick})`);
      request = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      previous = 0;
      if (entry.isIntersecting) request = requestAnimationFrame(tick);
    });
    observer.observe(frame);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(request);
    };
  }, [moving]);

  const fire = useCallback(() => {
    const now = performance.now();
    if (now - firedAt.current < RECOIL_MS) return;
    firedAt.current = now;
    const { x, y } = position.current;
    setShots((current) =>
      current.length < SHOTS_IN_SERIES ? [...current, { x, y, score: scoreShot(x, y) }] : current
    );
  }, []);

  return (
    <div ref={frameRef} className="mx-auto w-full max-w-[27rem]">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-heading text-xl font-bold">Can you shoot a ten?</h2>
        <p className="tabular-nums text-white/85">
          {started ? `Shot ${shots.length} of ${SHOTS_IN_SERIES}` : 'Ten shots'}
        </p>
      </div>

      {/* The button below does the same job for keyboards and screen readers. */}
      <svg
        viewBox="-66 -66 132 132"
        className={`mt-4 block aspect-square w-full touch-manipulation select-none rounded-lg bg-[#F3EEDF] shadow-2xl ${
          finished ? '' : 'cursor-crosshair'
        }`}
        onClick={finished ? undefined : fire}
        aria-hidden
        data-testid="target"
      >
        <circle r={BLACK_RADIUS} fill="#15191A" />
        {RINGS.filter((ring) => ringRadius(ring) < 66).map((ring) => (
          <circle
            key={ring}
            r={ringRadius(ring)}
            fill="none"
            stroke={ringRadius(ring) > BLACK_RADIUS ? '#15191A' : '#F3EEDF'}
            strokeOpacity={0.75}
            strokeWidth={0.35}
          />
        ))}
        {NUMBERED.flatMap((ring) => {
          const at = ringRadius(ring) - 4;
          return [
            [at, 0],
            [-at, 0],
            [0, at],
            [0, -at],
          ].map(([x, y]) => (
            <text
              key={`${ring}-${x}-${y}`}
              x={x}
              y={y}
              fill="#F3EEDF"
              fontSize={4}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {ring}
            </text>
          ));
        })}
        {shots.map((shot, index) => {
          const isLast = index === shots.length - 1;
          return (
            <g key={index} transform={`translate(${shot.x} ${shot.y})`}>
              {isLast && !reducedMotion && <circle className="target-ripple" r={BULLET_RADIUS} />}
              <circle
                r={BULLET_RADIUS}
                fill={isLast ? '#F0C04F' : '#5FA98A'}
                fillOpacity={isLast ? 1 : 0.85}
                stroke="#15191A"
                strokeWidth={0.4}
              />
            </g>
          );
        })}
        {!finished && (
          <g ref={sightRef} transform={`translate(${START.x} ${START.y})`} pointerEvents="none">
            <circle r={13} fill="none" stroke="#fff" strokeWidth={2.2} strokeOpacity={0.95} />
            <path d="M-21 0H-13M13 0H21M0 13V21" stroke="#fff" strokeWidth={2.2} />
          </g>
        )}
      </svg>

      <div className="mt-4 flex min-h-[3.5rem] items-center justify-between gap-4">
        <div aria-live="polite">
          {finished ? (
            <>
              <p className="font-heading text-2xl font-bold tabular-nums">
                Your series: {total.toFixed(1)}
              </p>
              <p className="text-white/85">{resultLine(total, best)}</p>
            </>
          ) : last ? (
            <p className="font-heading text-3xl font-bold tabular-nums">
              {last.score.toFixed(1)}
              <span className="ml-3 text-base font-semibold text-white/85">
                Total {total.toFixed(1)}
              </span>
            </p>
          ) : (
            <p className="text-white/85">
              {best
                ? `Score to beat: ${best.score.toFixed(1)}, shot by ${best.name}.`
                : 'Wait for the sight to settle, then take the shot.'}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={finished ? () => setShots([]) : fire}
          className="min-h-[48px] shrink-0 rounded-md bg-white px-6 font-semibold text-satrf-navy transition-colors hover:bg-[#F0C04F] focus:outline-none focus-visible:ring-2 focus-visible:ring-satrf-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#06231A]"
        >
          {finished ? 'Shoot again' : 'Take the shot'}
        </button>
      </div>
      {finished && (
        <p className="mt-2">
          <Link
            href="/coaching"
            className="font-semibold text-[#F0C04F] underline underline-offset-4 hover:text-white"
          >
            Learn how it is done for real
          </Link>
        </p>
      )}
    </div>
  );
}
