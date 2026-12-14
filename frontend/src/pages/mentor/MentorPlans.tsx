import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

function formatNoteEntries(raw?: string) {
  if (!raw?.trim()) return [];
  const entries = raw
    .split(/\n\n+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const m = chunk.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);
      if (m) {
        const ts = Date.parse(m[1]);
        return {
          time: Number.isNaN(ts) ? m[1] : new Date(ts).toLocaleString(),
          text: m[2].trim(),
        };
      }
      return { time: '', text: chunk };
    });
  // Collapse consecutive identical messages (legacy spam)
  const deduped: { time: string; text: string }[] = [];
  for (const entry of entries) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.text.trim().toLowerCase() === entry.text.trim().toLowerCase()) {
      prev.time = entry.time || prev.time; // keep latest timestamp
      continue;
    }
    deduped.push(entry);
  }
  return deduped;
}

export default function MentorPlans() {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [replyByPlan, setReplyByPlan] = useState<Record<string, string>>({});

  const { data: plans, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['mentor-plans'],
    queryFn: async () => (await api.get('/mentorship/plans')).data.data,
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    refetchInterval: 15000,
  });

  const publish = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/mentorship/plans/${id}`, { status: 'published' });
      return res.data;
    },
    onSuccess: (data) => {
      setError('');
      setSuccess(data?.message || 'Plan published');
      qc.invalidateQueries({ queryKey: ['mentor-plans'] });
    },
    onError: (err: any) => {
      setSuccess('');
      setError(err?.response?.data?.message || err?.response?.data?.error || 'Failed to publish plan');
    },
  });

  const respond = useMutation({
    mutationFn: async ({ planId, message }: { planId: string; message: string }) => {
      const res = await api.post(`/mentorship/plans/${planId}/mentor-response`, { message });
      return res.data;
    },
    onSuccess: (data, vars) => {
      setError('');
      setSuccess(data?.message || 'Response sent to student');
      setReplyByPlan((prev) => ({ ...prev, [vars.planId]: '' }));
      qc.invalidateQueries({ queryKey: ['mentor-plans'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err: any) => {
      setSuccess('');
      setError(err?.response?.data?.message || err?.response?.data?.error || 'Failed to send response');
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const updateRequests =
    notifData?.notifications?.filter((n: any) => n.type === 'plan_update_request' && !n.isRead) ||
    [];

  if (isLoading) return <div className="text-slate-500">Loading plans…</div>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mentorship plans</h1>
        <button className="btn-secondary text-xs" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-200">{success}</div>
      )}

      {updateRequests.length > 0 && (
        <div className="mb-6 space-y-2">
          <h2 className="text-sm font-semibold text-amber-800">Student update requests</h2>
          {updateRequests.map((n: any) => (
            <div
              key={n._id}
              className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-100 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <div className="font-medium">{n.title}</div>
              <p className="mt-1">{n.body}</p>
              <p className="mt-1 text-xs text-amber-700">
                Open the plan below and use “Send response to student” to reply with a custom update.
              </p>
              <div className="mt-2 flex gap-2">
                <button className="btn-secondary text-xs" onClick={() => markRead.mutate(n._id)}>
                  Mark read
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!plans?.length && (
        <div className="card text-slate-500">
          No plans yet. Accept a student request first, generate a plan, then publish it.
        </div>
      )}

      <div className="space-y-4">
        {plans?.map((p: any) => (
          <div key={p._id} className="card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold">{p.content?.careerObjective || 'Mentorship plan'}</h2>
                <p className="text-sm text-slate-500">
                  Student: {p.student?.firstName} {p.student?.lastName}
                </p>
                <p className="mt-1 text-xs text-slate-400">Status: {p.status}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize dark:bg-slate-800">
                  {p.status}
                </span>
                {(p.status === 'draft' || !p.status) && (
                  <button
                    className="btn-primary text-xs"
                    onClick={() => {
                      setError('');
                      setSuccess('');
                      publish.mutate(p._id);
                    }}
                    disabled={publish.isPending}
                  >
                    {publish.isPending ? 'Publishing…' : 'Publish'}
                  </button>
                )}
              </div>
            </div>

            {p.content?.currentSkillAssessment && (
              <p className="text-sm text-slate-600">{p.content.currentSkillAssessment}</p>
            )}
            {p.content?.identifiedSkillGaps?.length > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                Gaps: {p.content.identifiedSkillGaps.join(', ')}
              </p>
            )}

            {p.studentNotes && (
              <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950/40 px-3 py-3 text-sm dark:border-indigo-800 dark:bg-indigo-950/40">
                <div className="mb-1 font-semibold text-indigo-900 dark:text-indigo-200">
                  Student notes / update requests
                </div>
                <ul className="space-y-2">
                  {formatNoteEntries(p.studentNotes).map((entry, i) => (
                    <li key={i} className="rounded-md bg-white/70 px-2.5 py-2 dark:bg-slate-900/50">
                      {entry.time && (
                        <div className="text-[11px] text-indigo-600/80 dark:text-indigo-300/80">{entry.time}</div>
                      )}
                      <div className="text-slate-800 dark:text-slate-100">{entry.text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {p.mentorNotes && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 px-3 py-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="mb-1 font-semibold text-emerald-900 dark:text-emerald-200">
                  Your previous responses
                </div>
                <ul className="space-y-2">
                  {formatNoteEntries(p.mentorNotes).map((entry, i) => (
                    <li key={i} className="rounded-md bg-white/70 px-2.5 py-2 dark:bg-slate-900/50">
                      {entry.time && (
                        <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">{entry.time}</div>
                      )}
                      <div className="text-slate-800 dark:text-slate-100">{entry.text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(p.status === 'published' || p.status === 'in_progress' || p.status === 'draft') && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <label className="label">Respond to student / custom plan update</label>
                <textarea
                  className="input min-h-[90px]"
                  placeholder="Example: Added more TypeScript practice in week 3. Let's review your mini-project next session."
                  value={replyByPlan[p._id] || ''}
                  onChange={(e) => setReplyByPlan({ ...replyByPlan, [p._id]: e.target.value })}
                />
                <button
                  type="button"
                  className="btn-primary mt-2 text-xs"
                  disabled={respond.isPending}
                  onClick={() => {
                    const message = (replyByPlan[p._id] || '').trim();
                    if (!message) {
                      setError('Write a response message for the student');
                      return;
                    }
                    setError('');
                    setSuccess('');
                    respond.mutate({ planId: p._id, message });
                  }}
                >
                  {respond.isPending ? 'Sending…' : 'Send response to student'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
