import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../../services/api';
import { axisTick, chartColors, tooltipProps } from '../../lib/chartTheme';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/admin/analytics')).data.data,
  });

  if (isLoading) return <div className="text-slate-500">Loading…</div>;

  const chartData = [
    { name: 'Students', value: data?.users?.students ?? 0 },
    { name: 'Mentors', value: data?.users?.mentors ?? 0 },
    { name: 'Admins', value: data?.users?.admins ?? 0 },
    { name: 'Pending', value: data?.requests?.pending ?? 0 },
    { name: 'Accepted', value: data?.requests?.accepted ?? 0 },
    { name: 'Plans', value: data?.plans ?? data?.plansTotal ?? 0 },
  ];

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Admin analytics</h1>
      <p className="mb-6 text-sm text-slate-500">Platform overview for MentorMatch</p>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="text-sm text-slate-500">Students</div>
          <div className="text-2xl font-bold text-slate-950 dark:text-slate-50">{data?.users?.students ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Mentors</div>
          <div className="text-2xl font-bold text-slate-950 dark:text-slate-50">{data?.users?.mentors ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Pending requests</div>
          <div className="text-2xl font-bold text-marker-700 dark:text-marker-400">{data?.requests?.pending ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Accepted matches</div>
          <div className="text-2xl font-bold text-brand-600 dark:text-brand-300">{data?.requests?.accepted ?? 0}</div>
        </div>
      </div>

      <div className="card mb-8">
        <h2 className="mb-4 font-semibold">Distribution</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={chartColors.grid} />
              <XAxis
                dataKey="name"
                tick={axisTick}
                axisLine={{ stroke: chartColors.grid }}
                tickLine={false}
              />
              <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipProps} />
              <Bar dataKey="value" name="Count" fill={chartColors.primary} radius={[3, 3, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">Total users</div>
          <div className="text-xl font-bold">
            {(data?.users?.students ?? 0) + (data?.users?.mentors ?? 0) + (data?.users?.admins ?? 0)}
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Total requests</div>
          <div className="text-xl font-bold">
            {(data?.requests?.pending ?? 0) + (data?.requests?.accepted ?? 0) + (data?.requests?.rejected ?? 0)}
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Match rate</div>
          <div className="text-xl font-bold">
            {(() => {
              const a = data?.requests?.accepted ?? 0;
              const p = data?.requests?.pending ?? 0;
              const r = data?.requests?.rejected ?? 0;
              const t = a + p + r;
              return t ? `${Math.round((a / t) * 100)}%` : '—';
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
