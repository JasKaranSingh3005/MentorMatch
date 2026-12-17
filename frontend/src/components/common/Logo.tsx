import clsx from 'clsx';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={clsx('h-7 w-7 shrink-0', className)}>
      <rect width="32" height="32" rx="7" className="fill-brand-600 dark:fill-brand-300" />
      <circle cx="12" cy="16" r="6" fill="none" strokeWidth="2.5" className="stroke-slate-50 dark:stroke-brand-950" />
      <circle cx="20" cy="16" r="6" fill="none" strokeWidth="2.5" className="stroke-marker-400" />
    </svg>
  );
}

export default function Logo({ className, compactOnXs = false }: { className?: string; compactOnXs?: boolean }) {
  return (
    <span className={clsx('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span
        className={clsx(
          'whitespace-nowrap font-display text-base font-semibold tracking-tight text-slate-950 dark:text-slate-50 sm:text-lg',
          compactOnXs && 'max-[380px]:sr-only'
        )}
      >
        MentorMatch
      </span>
    </span>
  );
}
