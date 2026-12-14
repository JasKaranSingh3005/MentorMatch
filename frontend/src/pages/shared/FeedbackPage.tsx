import { FormEvent, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

export default function FeedbackPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [to, setTo] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { data: feedback, isLoading } = useQuery({
    queryKey: ['feedback'],
    queryFn: async () => (await api.get('/feedback')).data.data,
  });

  const { data: requests } = useQuery({
    queryKey: ['requests-for-feedback'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  const contacts = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    for (const r of requests || []) {
      if (r.status !== 'accepted') continue;
      if (user?.role === 'student' && r.mentor) {
        list.push({ id: r.mentor._id, name: `${r.mentor.firstName} ${r.mentor.lastName}` });
      }
      if (user?.role === 'mentor' && r.student) {
        list.push({ id: r.student._id, name: `${r.student.firstName} ${r.student.lastName}` });
      }
    }
    return Array.from(new Map(list.map((c) => [c.id, c])).values());
  }, [requests, user?.role]);

  const submit = useMutation({
    mutationFn: async () => {
      const res = await api.post('/feedback', { to, rating, comment });
      return res.data;
    },
    onSuccess: (data) => {
      setSuccess(data?.message || 'Feedback submitted');
      setError('');
      setComment('');
      setRating(5);
      qc.invalidateQueries({ queryKey: ['feedback'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Submit failed'),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!to) {
      setError('Select who you are rating');
      return;
    }
    submit.mutate();
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Feedback & ratings</h1>
      <p className="mb-6 text-sm text-slate-500">Rate your mentor or mentee after working together.</p>

      {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {success && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{success}</div>}

      <form onSubmit={onSubmit} className="card mb-8 space-y-3">
        <div>
          <label className="label">Rate</label>
          <select className="input max-w-md" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Select person…</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Rating</label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className="rounded-lg p-1.5 transition hover:bg-amber-50"
                aria-label={`${n} stars`}
              >
                <Star
                  className={`h-6 w-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                />
              </button>
            ))}
            <span className="ml-2 self-center text-sm text-slate-500">{rating}/5</span>
          </div>
        </div>
        <div>
          <label className="label">Comment</label>
          <textarea
            className="input min-h-[90px]"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What went well? What could improve?"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={submit.isPending}>
          {submit.isPending ? 'Submitting…' : 'Submit feedback'}
        </button>
      </form>

      <h2 className="mb-3 font-semibold">Recent feedback</h2>
      {isLoading && <div className="text-slate-400">Loading…</div>}
      {!feedback?.length && !isLoading && <div className="card text-slate-500">No feedback yet.</div>}
      <div className="space-y-3">
        {feedback?.map((f: any) => (
          <div key={f._id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm">
                <span className="font-medium">
                  {f.from?.firstName} {f.from?.lastName}
                </span>
                <span className="text-slate-400"> → </span>
                <span className="font-medium">
                  {f.to?.firstName} {f.to?.lastName}
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < f.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                  />
                ))}
              </div>
            </div>
            {f.comment && <p className="mt-2 text-sm text-slate-600">{f.comment}</p>}
            <div className="mt-1 text-xs text-slate-400">{new Date(f.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
