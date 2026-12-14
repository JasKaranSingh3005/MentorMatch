import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';

export default function MentorProgress() {
  const { data: requests } = useQuery({
    queryKey: ['mentor-requests'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  const mentees =
    requests
      ?.filter((r: any) => r.status === 'accepted')
      .map((r: any) => r.student)
      .filter(Boolean) || [];

  // unique by id
  const unique = Array.from(
    new Map(mentees.map((s: any) => [s._id || s.id || s, s])).values()
  );

  const [selectedId, setSelectedId] = useState<string>('');

  const studentId = selectedId || (unique[0] as any)?._id || '';

  const { data: summary, isFetching } = useQuery({
    queryKey: ['mentee-summary', studentId],
    enabled: Boolean(studentId),
    queryFn: async () =>
      (await api.get(`/progress/summary?studentId=${studentId}`)).data.data,
  });

  const { data: milestones } = useQuery({
    queryKey: ['mentee-milestones', studentId],
    enabled: Boolean(studentId),
    queryFn: async () =>
      (await api.get(`/progress/milestones?studentId=${studentId}`)).data.data,
  });

  const { data: updates } = useQuery({
    queryKey: ['mentee-updates', studentId],
    enabled: Boolean(studentId),
    queryFn: async () =>
      (await api.get(`/progress/updates?studentId=${studentId}`)).data.data,
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Mentee progress</h1>

      {!unique.length && (
        <div className="card text-slate-500">
          No active mentees yet. Accept a mentorship request first.
        </div>
      )}

      {unique.length > 0 && (
        <>
          <div className="mb-4">
            <label className="label">Select mentee</label>
            <select
              className="input max-w-md"
              value={studentId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {unique.map((s: any) => (
                <option key={s._id} value={s._id}>
                  {s.firstName} {s.lastName}
                </option>
              ))}
            </select>
          </div>

          {isFetching && <div className="text-sm text-slate-400">Loading…</div>}

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="card">
              <div className="text-sm text-slate-500">Overall</div>
              <div className="text-2xl font-bold">{summary?.overallProgress ?? 0}%</div>
            </div>
            <div className="card">
              <div className="text-sm text-slate-500">Goals</div>
              <div className="text-2xl font-bold">
                {summary?.goalsCompleted ?? 0}/{summary?.goalsTotal ?? 0}
              </div>
            </div>
            <div className="card">
              <div className="text-sm text-slate-500">Milestones</div>
              <div className="text-2xl font-bold">
                {summary?.milestonesCompleted ?? 0}/{summary?.milestonesTotal ?? 0}
              </div>
            </div>
          </div>

          <div className="mb-6 card">
            <h2 className="mb-3 font-semibold">Milestones</h2>
            {!milestones?.length && (
              <p className="text-sm text-slate-500">
                No milestones yet. Ask the student to sync milestones from their published plan.
              </p>
            )}
            <ul className="space-y-2 text-sm">
              {milestones?.map((m: any) => (
                <li key={m._id} className="flex justify-between gap-2">
                  <span>
                    {m.title}
                    {m.targetWeek != null ? ` (week ${m.targetWeek})` : ''}
                  </span>
                  <span
                    className={
                      m.status === 'completed' ? 'text-green-600' : 'text-slate-400 capitalize'
                    }
                  >
                    {m.status?.replace('_', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="mb-3 font-semibold">Recent updates & feedback</h2>
            {!updates?.length && <p className="text-sm text-slate-500">No updates yet.</p>}
            <ul className="space-y-3">
              {updates?.map((u: any) => (
                <li key={u._id} className="border-b border-slate-100 pb-2 text-sm last:border-0">
                  <div className="font-medium">{u.title}</div>
                  <p className="text-slate-600">{u.content}</p>
                  <div className="text-xs text-slate-400">
                    {u.type?.replace('_', ' ')} · {new Date(u.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
