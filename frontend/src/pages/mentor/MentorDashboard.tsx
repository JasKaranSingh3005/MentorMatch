import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

export default function MentorDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: requests } = useQuery({
    queryKey: ['mentor-requests'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    refetchInterval: 15000,
  });

  const pending = requests?.filter((r: any) => r.status === 'pending')?.length || 0;
  const accepted = requests?.filter((r: any) => r.status === 'accepted')?.length || 0;
  const unread = notifData?.unread || 0;
  const updateReqs =
    notifData?.notifications?.filter((n: any) => n.type === 'plan_update_request' && !n.isRead) || [];

  const tallies = [
    { label: 'Active mentees', value: accepted },
    { label: 'All-time requests', value: requests?.length || 0 },
    { label: 'Unread notifications', value: unread },
  ];

  return (
    <div className="animate-fade-in flex flex-col gap-10">
      <header>
        <h1 className="page-title">Hi {user?.firstName}, thanks for showing up.</h1>
        <p className="page-subtitle">Your mentees, at a glance.</p>
      </header>

      <section className="grid gap-4 md:grid-cols-[1.2fr_2fr]">
        <Link
          to="/app/mentor/requests"
          className="group flex flex-col justify-between gap-6 rounded-lg bg-brand-600 p-6 text-slate-50 transition-colors hover:bg-brand-700 dark:bg-brand-800 dark:hover:bg-brand-700"
        >
          <span className="text-sm text-brand-100">Waiting on you</span>
          <span className="flex items-end justify-between gap-4">
            <span>
              <span className="block font-display text-6xl font-semibold leading-none">{pending}</span>
              <span className="mt-2 block text-sm text-brand-100">
                pending {pending === 1 ? 'request' : 'requests'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold">
              Review
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </span>
        </Link>
        <dl className="card-static grid grid-cols-3 divide-x divide-slate-200 p-0 dark:divide-slate-800">
          {tallies.map((t) => (
            <div key={t.label} className="flex flex-col justify-between gap-4 p-5">
              <dt className="text-sm text-slate-500 dark:text-slate-400">{t.label}</dt>
              <dd className="stat-value">{t.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {updateReqs.length > 0 && (
        <section
          className="rounded-lg border border-marker-300 bg-marker-50 p-5 dark:border-marker-800 dark:bg-marker-950/40"
          aria-labelledby="updates-heading"
        >
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 id="updates-heading" className="font-semibold text-slate-950 dark:text-marker-100">
              Students asked for plan changes
            </h2>
            <Link to="/app/mentor/plans" className="btn-secondary px-3 py-1.5 text-xs">
              Open plans
            </Link>
          </div>
          <ul className="flex flex-col gap-2 text-sm text-slate-800 dark:text-marker-100">
            {updateReqs.slice(0, 3).map((n: any) => (
              <li key={n._id}>
                <strong className="font-semibold">{n.title}</strong> — {n.body}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="mentor-next">
        <h2 id="mentor-next" className="eyebrow mb-3">
          Shortcuts
        </h2>
        <ul className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {[
            { to: '/app/mentor/plans', title: 'Plans', desc: 'Edit, publish, and respond to updates' },
            { to: '/app/mentor/progress', title: 'Mentee progress', desc: 'See who’s on track' },
            { to: '/app/mentor/resources', title: 'Resources', desc: 'Share links and files once' },
          ].map((s) => (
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
