import { FormEvent, useState } from 'react';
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

export default function StudentPlans() {
  const qc = useQueryClient();
  const [messageByPlan, setMessageByPlan] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const { data: plans, isLoading } = useQuery({
    queryKey: ['my-plans'],
    queryFn: async () => (await api.get('/mentorship/plans')).data.data,
  });

  const requestUpdate = useMutation({
    mutationFn: async ({ planId, message }: { planId: string; message: string }) => {
      const res = await api.post(`/mentorship/plans/${planId}/request-update`, { message });
      return res.data;
    },
    onSuccess: (data) => {
      setError('');
      setFeedback(data?.message || 'Update request sent to your mentor');
      qc.invalidateQueries({ queryKey: ['my-plans'] });
      qc.invalidateQueries({ queryKey: ['progress-updates'] });
    },
    onError: (err: any) => {
      setFeedback('');
      setError(err?.response?.data?.message || err?.response?.data?.error || 'Failed to send update request');
    },
  });

  const submitProgress = useMutation({
    mutationFn: async (payload: { plan: string; title: string; content: string; progressPercentage?: number }) => {
      const res = await api.post('/progress/updates', {
        ...payload,
        type: 'weekly',
      });
      return res.data;
    },
    onSuccess: () => {
      setError('');
      setFeedback('Progress update submitted');
      qc.invalidateQueries({ queryKey: ['progress-summary'] });
    },
    onError: (err: any) => {
      setFeedback('');
      setError(err?.response?.data?.message || 'Failed to submit progress');
    },
  });

  const onRequestUpdate = (e: FormEvent, planId: string) => {
    e.preventDefault();
    const message = (messageByPlan[planId] || '').trim();
    if (!message) {
      setError('Write a short message about what you want changed or updated');
      return;
    }
    requestUpdate.mutate({ planId, message });
  };

  const onSubmitProgress = (e: FormEvent, planId: string) => {
    e.preventDefault();
    const content = (messageByPlan[planId] || '').trim();
    if (!content) {
      setError('Write what you completed or need help with');
      return;
    }
    submitProgress.mutate({
      plan: planId,
      title: 'Weekly progress update',
      content,
    });
  };

  if (isLoading) return <div className="text-slate-500">Loading…</div>;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Mentorship plans</h1>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {feedback && (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-200">{feedback}</div>
      )}

      {!plans?.length && (
        <div className="card text-slate-500">
          No plans yet. Plans appear after a mentor accepts your request and publishes a plan.
        </div>
      )}

      <div className="space-y-4">
        {plans?.map((p: any) => (
          <div key={p._id} className="card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{p.content?.careerObjective || 'Mentorship plan'}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize dark:bg-slate-800">
                {p.status}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Mentor: {p.mentor?.firstName} {p.mentor?.lastName}
            </p>
            {p.content?.identifiedSkillGaps?.length > 0 && (
              <p className="mt-2 text-sm">Gaps: {p.content.identifiedSkillGaps.join(', ')}</p>
            )}

            {p.content?.weeklySchedule?.length > 0 && (
              <div className="mt-4">
                <h3 className="mb-2 text-sm font-medium">Weekly schedule</h3>
                <div className="space-y-2">
                  {p.content.weeklySchedule.map((w: any) => (
                    <div key={w.week} className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800">
                      <strong>Week {w.week}:</strong> {w.focus}
                      {w.activities?.length > 0 && (
                        <div className="mt-1 text-xs text-slate-500">{w.activities.join(' · ')}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {p.mentorNotes && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 px-3 py-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="mb-1 font-semibold text-emerald-900 dark:text-emerald-200">Mentor responses</div>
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

            {p.content?.milestones?.length > 0 && (
              <div className="mt-4">
                <h3 className="mb-2 text-sm font-medium">Milestones</h3>
                <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                  {p.content.milestones.map((m: any, i: number) => (
                    <li key={i}>
                      Week {m.targetWeek}: {m.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(p.status === 'published' || p.status === 'in_progress') && (
              <form className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <label className="label">Your update or request</label>
                <textarea
                  className="input min-h-[90px]"
                  placeholder="Example: I finished week 1 tasks. Can we add more TypeScript practice in week 3?"
                  value={messageByPlan[p._id] || ''}
                  onChange={(e) => setMessageByPlan({ ...messageByPlan, [p._id]: e.target.value })}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-primary text-xs"
                    disabled={requestUpdate.isPending}
                    onClick={(e) => onRequestUpdate(e, p._id)}
                  >
                    {requestUpdate.isPending ? 'Sending…' : 'Request plan update'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    disabled={submitProgress.isPending}
                    onClick={(e) => onSubmitProgress(e, p._id)}
                  >
                    {submitProgress.isPending ? 'Saving…' : 'Submit progress update'}
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  “Request plan update” notifies your mentor. “Submit progress update” logs your weekly progress.
                </p>
              </form>
            )}

            {p.status === 'draft' && (
              <p className="mt-3 text-xs text-amber-700">
                This plan is still a draft. Your mentor needs to publish it before you can request updates.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
