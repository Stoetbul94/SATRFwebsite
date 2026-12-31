import { useEffect, useRef, useState } from 'react';
import { showNewYear } from '@/lib/newYear';
import styles from './NewYearGreeting.module.css';

type Phase = 'waiting' | 'playing' | 'done';

const FIREWORKS_START = 2700;
const LAST_BURST = 8500;
const END = 10500;
const SPARK_LIFE = 1900;
/** Gold, white and the colours of the flag. */
const COLOURS = ['#F0C04F', '#FFFFFF', '#2FB67C', '#F2564B', '#5B8DF0'];
/** Four shots walk in towards the middle, the fifth is a ten. */
const SHOTS = [
  { x: 27, y: -19, at: 0.4 },
  { x: -19, y: 14, at: 0.8 },
  { x: 11, y: 13, at: 1.2 },
  { x: -7, y: -7, at: 1.6 },
  { x: 0, y: 0, at: 2.05 },
];

interface Burst {
  x: number;
  y: number;
  size: number;
  colour: string;
  at: number;
}

/** Draws bursts shaped like the rings of a target. Returns a function that stops them. */
function playFireworks(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';

  const start = performance.now();
  let bursts: Burst[] = [];
  let next = FIREWORKS_START;
  let count = 0;
  let request = 0;

  const draw = (now: number) => {
    const time = now - start;
    if (time >= next && time < LAST_BURST) {
      // Left and right in turn, so the words in the middle stay easy to read.
      const side = count % 2 ? 0.7 + Math.random() * 0.26 : 0.04 + Math.random() * 0.26;
      bursts.push({
        x: side * width,
        y: (0.14 + Math.random() * 0.5) * height,
        size: Math.min(width * 0.24, height * 0.42) * (0.7 + Math.random() * 0.45),
        colour: COLOURS[count % COLOURS.length],
        at: time,
      });
      count += 1;
      next = time + 330 + Math.random() * 260;
    }

    ctx.clearRect(0, 0, width, height);
    bursts = bursts.filter((burst) => time - burst.at < SPARK_LIFE);
    for (const burst of bursts) {
      const age = (time - burst.at) / SPARK_LIFE;
      const spread = 1 - (1 - age) ** 3;
      const tail = 1 - (1 - Math.max(0, age - 0.07)) ** 3;
      const fall = 34 * age * age;
      ctx.strokeStyle = burst.colour;
      ctx.globalAlpha = Math.min(1, (1 - age) * 1.6);
      for (const [ring, sparks] of [[1, 26], [0.66, 18], [0.33, 10]]) {
        ctx.lineWidth = 1.4 + ring;
        ctx.beginPath();
        for (let i = 0; i < sparks; i += 1) {
          const angle = (i / sparks) * Math.PI * 2;
          const dx = Math.cos(angle) * burst.size * ring;
          const dy = Math.sin(angle) * burst.size * ring;
          ctx.moveTo(burst.x + dx * tail, burst.y + dy * tail + fall);
          ctx.lineTo(burst.x + dx * spread, burst.y + dy * spread + fall);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    request = requestAnimationFrame(draw);
  };
  request = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(request);
    ctx.clearRect(0, 0, width, height);
  };
}

export default function NewYearGreeting() {
  const [phase, setPhase] = useState<Phase>('waiting');
  const [over, setOver] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // A saved copy of the page can be older than the greeting.
    if (!showNewYear()) setOver(true);
    const lessMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setPhase(lessMotion ? 'done' : 'playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing' || !canvasRef.current) return;
    const stop = playFireworks(canvasRef.current);
    const timer = setTimeout(() => setPhase('done'), END);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [phase]);

  if (over) return null;

  return (
    <section
      aria-label="New Year greeting"
      className={`relative overflow-hidden bg-[#03110C] text-white ${phase === 'waiting' ? '' : styles[phase]}`}
      data-testid="new-year"
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-8 text-center sm:px-6 lg:px-8 lg:pb-12">
        <div aria-hidden className={`${styles.year} font-heading font-bold text-[#F0C04F]`}>
          <span>2</span>
          <div className={styles.zero}>
            <svg viewBox="-50 -50 100 100" className={`${styles.face} ${styles.target}`}>
              <circle r={48} fill="#F3EEDF" />
              <circle r={31} fill="#15191A" />
              {[40, 31, 23, 15, 7].map((r) => (
                <circle key={r} r={r} fill="none" stroke={r > 31 ? '#15191A' : '#F3EEDF'} strokeWidth={0.8} />
              ))}
              {SHOTS.map(({ x, y, at }) => (
                <circle
                  key={at}
                  className={styles.shot}
                  style={{ animationDelay: `${at}s` }}
                  cx={x}
                  cy={y}
                  r={4.6}
                  fill="#F0C04F"
                  stroke="#15191A"
                  strokeWidth={1}
                />
              ))}
            </svg>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/satrf-emblem-transparent.webp" alt="" className={`${styles.face} ${styles.emblem}`} />
          </div>
          <span>2</span>
          <span>7</span>
        </div>
        <p className="mt-5 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Happy New Year <span className="whitespace-nowrap">from SATRF</span>
        </p>
        <p className="mt-2 text-lg text-white/85">May your first shot of 2027 be a ten.</p>
        <button
          type="button"
          onClick={() => setPhase(phase === 'playing' ? 'done' : 'playing')}
          className="mt-3 min-h-[44px] px-4 text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {phase === 'done' ? 'Play again' : 'Stop the animation'}
        </button>
      </div>
    </section>
  );
}
