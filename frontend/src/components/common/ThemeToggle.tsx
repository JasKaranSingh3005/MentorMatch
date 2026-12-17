import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import clsx from 'clsx';

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  if (dark) root.classList.add('dark');
  else root.classList.remove('dark');
  localStorage.setItem('mm-theme', dark ? 'dark' : 'light');
}

/** Largest circle radius from (cx, cy) that covers the viewport. */
function coverRadius(cx: number, cy: number) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const distances = [
    Math.hypot(cx, cy),
    Math.hypot(w - cx, cy),
    Math.hypot(cx, h - cy),
    Math.hypot(w - cx, h - cy),
  ];
  return Math.ceil(Math.max(...distances));
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Light is the default; only enable dark when the user has chosen it.
    const preferDark = localStorage.getItem('mm-theme') === 'dark';
    setDark(preferDark);
    applyTheme(preferDark);
  }, []);

  const toggle = async () => {
    const next = !dark;
    const btn = btnRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canTransition =
      !reduceMotion &&
      typeof document.startViewTransition === 'function' &&
      btn != null;

    if (!canTransition) {
      setDark(next);
      applyTheme(next);
      return;
    }

    const rect = btn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const r = coverRadius(x, y);

    const root = document.documentElement;
    root.style.setProperty('--theme-x', `${x}px`);
    root.style.setProperty('--theme-y', `${y}px`);
    root.style.setProperty('--theme-r', `${r}px`);
    root.dataset.themeTransition = next ? 'to-dark' : 'to-light';

    try {
      const transition = document.startViewTransition(() => {
        setDark(next);
        applyTheme(next);
      });
      await transition.finished;
    } catch {
      setDark(next);
      applyTheme(next);
    } finally {
      delete root.dataset.themeTransition;
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={() => void toggle()}
      className={clsx(
        'theme-switch relative z-[1] inline-flex h-8 w-[3.25rem] shrink-0 items-center rounded-full p-0.5',
        'border transition-[background-color,border-color,box-shadow] duration-300 ease-out',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        'focus-visible:ring-offset-slate-50 dark:focus-visible:ring-offset-slate-950',
        dark
          ? 'border-slate-600 bg-slate-800'
          : 'border-slate-300 bg-slate-200/80'
      )}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      {/* Track icons */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-between px-1.5" aria-hidden>
        <Sun
          className={clsx(
            'h-3.5 w-3.5 transition-opacity duration-300',
            dark ? 'text-slate-500 opacity-40' : 'text-marker-600 opacity-90'
          )}
        />
        <Moon
          className={clsx(
            'h-3.5 w-3.5 transition-opacity duration-300',
            dark ? 'text-brand-300 opacity-90' : 'text-slate-400 opacity-40'
          )}
        />
      </span>

      {/* Sliding thumb */}
      <span
        aria-hidden
        className={clsx(
          'theme-switch-thumb relative z-[1] flex h-6 w-6 items-center justify-center rounded-full',
          'bg-white shadow-md shadow-slate-900/10',
          'transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]',
          'dark:bg-slate-100',
          dark ? 'translate-x-[1.35rem]' : 'translate-x-0'
        )}
      >
        {dark ? (
          <Moon className="h-3.5 w-3.5 text-slate-800" strokeWidth={2.25} />
        ) : (
          <Sun className="h-3.5 w-3.5 text-marker-600" strokeWidth={2.25} />
        )}
      </span>
    </button>
  );
}
