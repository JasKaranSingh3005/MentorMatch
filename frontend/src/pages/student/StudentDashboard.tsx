import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function StudentDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: summary } = useQuery({
    queryKey: ['progress-summary'],
    queryFn: async () => (await api.get('/progress/summary')).data.data,
  });
  const { data: requests } = useQuery({
    queryKey: ['my-requests'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  const activeRequests =
    requests?.filter((r: any) => r.status === 'pending' || r.status === 'accepted').length ?? 0;
  const progress = Math.min(100, Math.max(0, Number(summary?.overallProgress ?? 0)));

  const tallies = [
    { label: 'Goals done', value: `${summary?.goalsCompleted ?? 0}`, of: summary?.goalsTotal ?? 0 },
    { label: 'Milestones', value: `${summary?.milestonesCompleted ?? 0}`, of: summary?.milestonesTotal ?? 0 },
    { label: 'Open requests', value: `${activeRequests}` },
  ];

  const nextSteps = [
    { to: '/app/student/discover', title: 'Find a mentor', desc: 'See who fits your goals and why' },
    { to: '/app/student/plans', title: 'Open your plan', desc: 'This week’s tasks and milestones' },
    { to: '/app/student/assistant', title: 'Ask the career assistant', desc: 'Roadmaps, interview prep, resume help' },
    { to: '/app/student/progress', title: 'Update your progress', desc: 'Tick off goals as you go' },
  ];

  return (
    <div className="animate-fade-in flex flex-col gap-10">
      <header>
        <h1 className="page-title">
          {greeting()}, {user?.firstName}.
        </h1>
        <p className="page-subtitle">Here&apos;s where things stand.</p>
      </header>

      <section className="card-static grid gap-8 p-6 md:grid-cols-[1.4fr_1fr] md:p-8" aria-labelledby="progress-heading">
        <div>
          <h2 id="progress-heading" className="eyebrow">
            Overall progress
          </h2>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-6xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
              {progress}
            </span>
            <span className="text-xl text-slate-400">%</span>
          </div>
          <div
            className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall progress"
          >
            <div className="h-full rounded-full bg-brand-600 transition-all dark:bg-brand-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-4 border-slate-200 md:grid-cols-1 md:gap-3 md:border-l md:pl-8 dark:border-slate-800">
          {tallies.map((t) => (
            <div key={t.label} className="flex flex-col md:flex-row md:items-baseline md:justify-between">
              <dt className="text-sm text-slate-500 dark:text-slate-400">{t.label}</dt>
              <dd className="font-display text-2xl font-semibold text-slate-950 dark:text-slate-50">
                {t.value}
                {t.of !== undefined && <span className="text-base font-normal text-slate-400"> / {t.of}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="next-heading">
        <h2 id="next-heading" className="eyebrow mb-3">
          Where to next
        </h2>
        <ul className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {nextSteps.map((s) => (
            <li key={s.to} className="border-b border-slate-200 last:border-0 dark:border-slate-800">
              <Link
                to={s.to}
                className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex flex-col">
                  <span className="font-medium text-slate-950 dark:text-slate-50">{s.title}</span>
                  <span className="text-sm text-slate-500">{s.desc}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-950 dark:group-hover:text-slate-50"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
