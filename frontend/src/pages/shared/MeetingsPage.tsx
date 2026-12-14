import { FormEvent, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

export default function MeetingsPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [participantId, setParticipantId] = useState('');

  const { data: meetings, isLoading } = useQuery({
    queryKey: ['meetings'],
    queryFn: async () => (await api.get('/collaboration/meetings')).data.data,
  });

  const { data: requests } = useQuery({
    queryKey: ['requests-for-meetings'],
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
      const res = await api.post('/collaboration/meetings', {
        title,
        description,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        meetingLink: meetingLink || undefined,
        participants: participantId ? [participantId] : [],
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSuccess(data?.message || 'Meeting scheduled');
      setError('');
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      setMeetingLink('');
      setParticipantId('');
      qc.invalidateQueries({ queryKey: ['meetings'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err: any) => {
      setSuccess('');
      setError(err?.response?.data?.message || 'Could not create meeting');
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/collaboration/meetings/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meetings'] }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title || !startTime || !endTime) {
      setError('Title, start, and end time are required');
      return;
    }
    create.mutate();
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Meetings</h1>
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-200">{success}</div>
      )}

      <form onSubmit={onSubmit} className="card mb-8 grid gap-3 md:grid-cols-2">
        <h2 className="md:col-span-2 font-semibold">Schedule a meeting</h2>
        <div>
          <label className="label">Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Weekly check-in" />
        </div>
        <div>
          <label className="label">Participant</label>
          <select className="input" value={participantId} onChange={(e) => setParticipantId(e.target.value)}>
            <option value="">Select…</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Start</label>
          <input className="input" type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div>
          <label className="label">End</label>
          <input className="input" type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <label className="label">Meeting link (optional)</label>
          <input
            className="input"
            value={meetingLink}
            onChange={(e) => setMeetingLink(e.target.value)}
            placeholder="https://meet.google.com/..."
          />
        </div>
        <div className="md:col-span-2">
          <label className="label">Description</label>
          <textarea className="input min-h-[70px]" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Scheduling…' : 'Schedule meeting'}
          </button>
        </div>
      </form>

      <h2 className="mb-3 font-semibold">Upcoming & past</h2>
      {isLoading && <div className="text-slate-400">Loading…</div>}
      {!meetings?.length && !isLoading && <div className="card text-slate-500">No meetings yet.</div>}
      <div className="space-y-3">
        {meetings?.map((m: any) => (
          <div key={m._id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-medium">{m.title}</div>
                <div className="text-sm text-slate-500">
                  {new Date(m.startTime).toLocaleString()} → {new Date(m.endTime).toLocaleString()}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Organizer: {m.organizer?.firstName} {m.organizer?.lastName} · Status: {m.status}
                </div>
                {m.meetingLink && (
                  <a className="mt-1 inline-block text-sm text-brand-600" href={m.meetingLink} target="_blank" rel="noreferrer">
                    Join link
                  </a>
                )}
                {m.description && <p className="mt-2 text-sm text-slate-600">{m.description}</p>}
              </div>
              {m.status === 'scheduled' && (
                <div className="flex gap-2">
                  <button className="btn-secondary text-xs" onClick={() => updateStatus.mutate({ id: m._id, status: 'completed' })}>
                    Complete
                  </button>
                  <button className="btn-secondary text-xs" onClick={() => updateStatus.mutate({ id: m._id, status: 'cancelled' })}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
