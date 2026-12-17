import type { ReactNode } from 'react';

export default function AuthShell({
  title,
  subtitle,
  children,
  aside,
}: {
  title: ReactNode;
  subtitle: string;
  children: ReactNode;
  aside: ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 md:grid-cols-12 md:py-20">
      <div className="animate-slide-up md:col-span-5">
        <h1 className="text-balance text-3xl font-semibold text-slate-950 sm:text-4xl dark:text-slate-50">{title}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
      <aside
        className="animate-slide-up hidden md:col-span-6 md:col-start-7 md:block"
        style={{ animationDelay: '120ms' }}
      >
        {aside}
      </aside>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
    >
      {message}
    </div>
  );
}
