import { FormEvent, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../../services/api';
import { chartColors, tooltipProps } from '../../lib/chartTheme';

const COLORS = [chartColors.primary, chartColors.track];

export default function StudentProgress() {
  const qc = useQueryClient();
  const [goalTitle, setGoalTitle] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const { data: summary, isLoading } = useQuery({
    queryKey: ['progress-summary'],
    queryFn: async () => (await api.get('/progress/summary')).data.data,
  });
  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => (await api.get('/progress/goals')).data.data,
  });
  const { data: milestones } = useQuery({
    queryKey: ['milestones'],
    queryFn: async () => (await api.get('/progress/milestones')).data.data,
  });
  const { data: updates } = useQuery({
    queryKey: ['progress-updates'],
    queryFn: async () => (await api.get('/progress/updates')).data.data,
  });

  const syncMilestones = useMutation({
    mutationFn: async () => (await api.post('/progress/sync-milestones')).data,
    onSuccess: (data) => {
      setError('');
      setMessage(data?.message || 'Milestones synced');
      qc.invalidateQueries({ queryKey: ['milestones'] });
      qc.invalidateQueries({ queryKey: ['progress-summary'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Sync failed'),
  });

  const toggleMilestone = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/progress/milestones/${id}`, {
        status: status === 'completed' ? 'pending' : 'completed',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['milestones'] });
      qc.invalidateQueries({ queryKey: ['progress-summary'] });
    },
  });

  const addGoal = useMutation({
    mutationFn: async (title: string) =>
      api.post('/progress/goals', { title, status: 'in_progress', category: 'career' }),
    onSuccess: () => {
      setGoalTitle('');
      setMessage('Goal added');
      qc.invalidateQueries({ queryKey: ['goals'] });
      qc.invalidateQueries({ queryKey: ['progress-summary'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Could not add goal'),
  });

  const completeGoal = useMutation({
    mutationFn: async (id: string) =>
      api.patch(`/progress/goals/${id}`, { status: 'completed', progress: 100 }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] });
      qc.invalidateQueries({ queryKey: ['progress-summary'] });
    },
  });

  const onAddGoal = (e: FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    setError('');
    addGoal.mutate(goalTitle.trim());
  };

  if (isLoading) return <div className="text-slate-500">Loading…</div>;

  const chartData = [
    { name: 'Done', value: summary?.overallProgress || 0 },
    { name: 'Remaining', value: Math.max(0, 100 - (summary?.overallProgress || 0)) },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Progress</h1>
        <button
          className="btn-secondary text-xs"
          disabled={syncMilestones.isPending}
          onClick={() => syncMilestones.mutate()}
        >
          {syncMilestones.isPending ? 'Syncing…' : 'Sync milestones from plans'}
        </button>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {message && (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-200">{message}</div>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="card flex items-center gap-6">
          <div className="h-40 w-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="value" innerRadius={45} outerRadius={70} paddingAngle={2} stroke="none">
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipProps.contentStyle} itemStyle={tooltipProps.itemStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div className="text-3xl font-bold">{summary?.overallProgress ?? 0}%</div>
            <div className="text-sm text-slate-500">Overall completion</div>
            <div className="mt-3 text-sm">
              Goals: {summary?.goalsCompleted}/{summary?.goalsTotal}
              <br />
              Milestones: {summary?.milestonesCompleted}/{summary?.milestonesTotal}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold">Goals</h2>
          <form onSubmit={onAddGoal} className="mb-3 flex gap-2">
            <input
              className="input flex-1"
              placeholder="New goal…"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
            />
            <button type="submit" className="btn-primary text-xs" disabled={addGoal.isPending}>
              Add
            </button>
          </form>
          {!goals?.length && <p className="text-sm text-slate-500">No goals yet.</p>}
          <ul className="space-y-2">
            {goals?.map((g: any) => (
              <li key={g._id} className="flex items-center justify-between gap-2 text-sm">
                <span className={g.status === 'completed' ? 'line-through text-slate-400' : ''}>
                  {g.title}
                </span>
                {g.status !== 'completed' ? (
                  <button className="btn-secondary text-xs" onClick={() => completeGoal.mutate(g._id)}>
                    Complete
                  </button>
                ) : (
                  <span className="text-xs text-green-600">Done</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mb-8 card">
        <h2 className="mb-3 font-semibold">Milestones</h2>
        {!milestones?.length && (
          <p className="text-sm text-slate-500">
            No milestones yet. After your mentor publishes a plan, click <strong>Sync milestones from plans</strong>.
          </p>
        )}
        <ul className="space-y-2">
          {milestones?.map((m: any) => (
            <li
              key={m._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
            >
              <div>
                <div className={m.status === 'completed' ? 'line-through text-slate-400' : 'font-medium'}>
                  {m.title}
                </div>
                <div className="text-xs text-slate-500">
                  {m.targetWeek != null ? `Week ${m.targetWeek}` : ''}
                  {m.criteria ? ` · ${m.criteria}` : ''}
                </div>
              </div>
              <button
                className={m.status === 'completed' ? 'btn-secondary text-xs' : 'btn-primary text-xs'}
                disabled={toggleMilestone.isPending}
                onClick={() => toggleMilestone.mutate({ id: m._id, status: m.status })}
              >
                {m.status === 'completed' ? 'Undo' : 'Mark complete'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Recent updates</h2>
        {!updates?.length && <p className="text-sm text-slate-500">No updates yet.</p>}
        <ul className="space-y-3">
          {updates?.map((u: any) => (
            <li key={u._id} className="border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800">
              <div className="font-medium">{u.title}</div>
              <p className="text-slate-600 dark:text-slate-400">{u.content}</p>
              <div className="mt-1 text-xs text-slate-400">
                {u.type?.replace('_', ' ')} · {new Date(u.createdAt).toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
