import { FormEvent, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link2, Trash2, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

export default function ResourcesPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [accessId, setAccessId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { data: resources, isLoading } = useQuery({
    queryKey: ['resources'],
    queryFn: async () => (await api.get('/collaboration/resources')).data.data,
  });

  const { data: requests } = useQuery({
    queryKey: ['requests-for-resources'],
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

  const create = useMutation({
    mutationFn: async () => {
      const res = await api.post('/collaboration/resources', {
        title,
        url,
        accessList: accessId ? [accessId] : [],
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSuccess(data?.message || 'Resource shared');
      setError('');
      setTitle('');
      setUrl('');
      setAccessId('');
      qc.invalidateQueries({ queryKey: ['resources'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Share failed'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/collaboration/resources/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resources'] }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      setError('Title and URL are required');
      return;
    }
    create.mutate();
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Shared resources</h1>
      <p className="mb-6 text-sm text-slate-500">Share useful links, docs, and materials with your mentees.</p>

      {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {success && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{success}</div>}

      <form onSubmit={onSubmit} className="card mb-8 grid gap-3 md:grid-cols-2">
        <h2 className="md:col-span-2 flex items-center gap-2 font-semibold">
          <Link2 className="h-4 w-4 text-indigo-600" /> Share a link
        </h2>
        <div>
          <label className="label">Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="System design primer" />
        </div>
        <div>
          <label className="label">Share with</label>
          <select className="input" value={accessId} onChange={(e) => setAccessId(e.target.value)}>
            <option value="">Only me</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">URL</label>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        </div>
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Sharing…' : 'Share resource'}
          </button>
        </div>
      </form>

      <h2 className="mb-3 font-semibold">Your resources</h2>
      {isLoading && <div className="text-slate-400">Loading…</div>}
      {!resources?.length && !isLoading && <div className="card text-slate-500">No shared resources yet.</div>}
      <div className="space-y-3">
        {resources?.map((r: any) => (
          <div key={r._id} className="card flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="font-medium">{r.originalName || r.filename}</div>
              <a
                href={r.path}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
              >
                Open link <ExternalLink className="h-3 w-3" />
              </a>
              <div className="mt-1 text-xs text-slate-400">
                By {r.uploader?.firstName} {r.uploader?.lastName} · {new Date(r.createdAt).toLocaleString()}
              </div>
            </div>
            {String(r.uploader?._id || r.uploader) === String(user?.id) && (
              <button
                className="btn-secondary text-xs"
                onClick={() => remove.mutate(r._id)}
                disabled={remove.isPending}
              >
                <Trash2 className="mr-1 inline h-3 w-3" />
                Delete
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
