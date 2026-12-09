import React, { useEffect, useRef, useState } from 'react';
import { Mail, Terminal } from 'lucide-react';
import type { SiteMeta } from '../../types';

const GithubIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

interface AnsiCell {
  ch: string;
  r: number;
  g: number;
  b: number;
}

interface ParsedAnsi {
  rows: number;
  cols: number;
  grid: AnsiCell[][];
}

const ansiCache = new Map<string, Promise<ParsedAnsi>>();
const ANSI_TOKEN_RE = /\x1b\[38;2;(\d+);(\d+);(\d+)m([^\x1b])/g;

function parseAnsiArt(raw: string): ParsedAnsi {
  const lines = raw.replace(/\r/g, '').split('\n').filter((l) => l.length > 0);
  const grid: AnsiCell[][] = [];
  let maxCols = 0;

  for (const line of lines) {
    const row: AnsiCell[] = [];
    let matched = false;
    ANSI_TOKEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ANSI_TOKEN_RE.exec(line)) !== null) {
      matched = true;
      row.push({
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        ch: m[4],
      });
    }
    if (!matched) {
      // Plain ASCII fallback if file has no ANSI escape sequences
      const clean = line.replace(/\x1b\[[0-9;]*m/g, '');
      for (const ch of clean) {
        row.push({ r: 165, g: 180, b: 252, ch });
      }
    }
    if (row.length > maxCols) maxCols = row.length;
    grid.push(row);
  }

  return { rows: grid.length, cols: maxCols, grid };
}

function loadAnsiArt(src: string): Promise<ParsedAnsi> {
  const cached = ansiCache.get(src);
  if (cached) return cached;
  const p = fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${src}`);
      return res.text();
    })
    .then(parseAnsiArt);
  ansiCache.set(src, p);
  return p;
}

interface HeroBlockProps {
  siteMeta?: SiteMeta | null;
  asciiSrc?: string;
}

export const HeroBlock: React.FC<HeroBlockProps> = ({
  siteMeta,
  asciiSrc = '/cover-ascii.ans',
}) => {
  const [time, setTime] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);
  const [art, setArt] = useState<ParsedAnsi | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);

  // Live PKT clock
  useEffect(() => {
    const tz = siteMeta?.timezone || 'Asia/Karachi';
    const update = () => {
      setTime(
        new Date().toLocaleTimeString('en-GB', {
          timeZone: tz,
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [siteMeta?.timezone]);

  // Load ANSI cover art
  useEffect(() => {
    let active = true;
    loadAnsiArt(asciiSrc)
      .then((parsed) => {
        if (active) setArt(parsed);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [asciiSrc]);

  // Render crisp Retina ANSI ASCII canvas + interactive hover glow
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !art || art.cols === 0 || art.rows === 0) return;

    const paintComposite = () => {
      const base = baseCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!base || !ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);

      const ptr = pointerRef.current;
      if (ptr) {
        const radius = Math.max(canvas.width, canvas.height) * 0.22;
        const grad = ctx.createRadialGradient(
          ptr.x * canvas.width,
          ptr.y * canvas.height,
          0,
          ptr.x * canvas.width,
          ptr.y * canvas.height,
          radius
        );
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
        grad.addColorStop(0.5, 'rgba(99, 102, 241, 0.08)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    };

    const buildBaseLayer = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(rect.width * dpr);
      const height = Math.round(rect.height * dpr);
      canvas.width = width;
      canvas.height = height;

      const offscreen = baseCanvasRef.current || document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      baseCanvasRef.current = offscreen;

      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, width, height);

      const cellW = width / art.cols;
      const cellH = height / art.rows;
      const fontSize = Math.max(5, Math.min(cellH * 1.08, cellW * 1.85));

      ctx.font = `600 ${fontSize.toFixed(2)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      for (let r = 0; r < art.rows; r++) {
        const row = art.grid[r];
        const cy = (r + 0.5) * cellH;
        for (let c = 0; c < row.length; c++) {
          const cell = row[c];
          if (cell.ch === ' ') continue;
          ctx.fillStyle = `rgb(${cell.r},${cell.g},${cell.b})`;
          ctx.fillText(cell.ch, (c + 0.5) * cellW, cy);
        }
      }

      paintComposite();
    };

    buildBaseLayer();
    const ro = new ResizeObserver(() => buildBaseLayer());
    ro.observe(canvas);

    (canvas as any).__repaint = paintComposite;

    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [art]);

  const scheduleRepaint = () => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const fn = (canvasRef.current as any)?.__repaint;
      if (fn) fn();
    });
  };

  const iconForPlatform = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes('github')) return <GithubIcon />;
    if (p.includes('linkedin')) return <LinkedinIcon />;
    if (p.includes('mail') || p.includes('email')) return <Mail className="w-4 h-4" />;
    return <Terminal className="w-4 h-4" />;
  };

  return (
    <section className="animate-fade-in-up">
      {/* ANSI ASCII Cover Art Banner */}
      <div
        className={`relative aspect-[2.6/1] sm:aspect-[2.75/1] w-full overflow-hidden rounded-xl border border-white/[0.06] bg-zinc-950 select-none ${
          art ? '' : 'image-shimmer'
        }`}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          };
          scheduleRepaint();
        }}
        onMouseLeave={() => {
          pointerRef.current = null;
          scheduleRepaint();
        }}
      >
        <canvas
          ref={canvasRef}
          aria-label="Profile ASCII cover art"
          className={`h-full w-full block transition-opacity duration-500 ease-out ${
            art ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
        />
      </div>

      {/* Overlapping Portrait */}
      <div className="relative px-4 sm:px-6">
        <div className="-mt-10 sm:-mt-12 h-20 w-20 sm:h-24 sm:w-24 rounded-[15%] overflow-hidden ring-4 ring-black bg-[#18181b] image-shimmer">
          <img
            src={siteMeta?.avatar || '/profile.jpg'}
            alt={siteMeta?.name || 'Rohan Ghalib'}
            onLoad={() => setImgLoaded(true)}
            className={`h-full w-full object-cover grayscale contrast-110 transition-opacity duration-700 ease-out ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Name + Live Clock */}
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {siteMeta?.name || 'Rohan Ghalib'}
          </h1>
          <span className="font-mono text-xs text-[#71717a] tabular-nums">
            {time ? `${time} @ ${siteMeta?.timezoneLabel || 'PKT'}` : ''}
          </span>
        </div>

        {/* Compact 16x16 Social Icons */}
        <div className="mt-2.5 flex items-center gap-3.5">
          {(siteMeta?.socials || []).map((s) => (
            <a
              key={s.platform}
              href={s.url}
              target={s.url.startsWith('mailto:') ? undefined : '_blank'}
              rel={s.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              aria-label={s.platform}
              title={s.platform}
              className="text-white/40 hover:text-[#6366f1] hover:-translate-y-0.5 transition-all duration-200"
            >
              {iconForPlatform(s.platform)}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
