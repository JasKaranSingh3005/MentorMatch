import { FormEvent, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, Lock, Globe } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

export default function TeamsPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { data: teams, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: async () => (await api.get('/collaboration/teams')).data.data,
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await api.post('/collaboration/teams', {
        name,
        description,
        isPublic,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSuccess(data?.message || 'Team created');
      setError('');
      setName('');
      setDescription('');
      setSkills('');
      qc.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Could not create team'),
  });

  const join = useMutation({
    mutationFn: async (id: string) => api.post(`/collaboration/teams/${id}/join`),
    onSuccess: () => {
      setSuccess('Joined team');
      qc.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Could not join'),
  });

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Team name is required');
      return;
    }
    create.mutate();
  };

  const isMember = (team: any) => {
    const ids = [
      ...(team.members || []).map((m: any) => String(m._id || m)),
      ...(team.mentors || []).map((m: any) => String(m._id || m)),
      String(team.owner?._id || team.owner),
    ];
    return ids.includes(String(user?.id));
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Teams</h1>
      <p className="mb-6 text-sm text-slate-500">
        Collaborate with peers and mentors around shared skills and goals.
      </p>

      {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
      {success && (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{success}</div>
      )}

      <form onSubmit={onCreate} className="card mb-8 grid gap-3 md:grid-cols-2">
        <h2 className="md:col-span-2 flex items-center gap-2 font-semibold">
          <Plus className="h-4 w-4 text-indigo-600" /> Create a team
        </h2>
        <div>
          <label className="label">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full-stack study group" />
        </div>
        <div>
          <label className="label">Skills (comma-separated)</label>
          <input className="input" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Node, System Design" />
        </div>
        <div className="md:col-span-2">
          <label className="label">Description</label>
          <textarea
            className="input min-h-[70px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will this team focus on?"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
          Public team (anyone can join)
        </label>
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create team'}
          </button>
        </div>
      </form>

      <h2 className="mb-3 font-semibold">Browse teams</h2>
      {isLoading && <div className="text-slate-400">Loading…</div>}
      {!teams?.length && !isLoading && <div className="card text-slate-500">No teams yet. Create the first one.</div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {teams?.map((team: any) => {
          const member = isMember(team);
          return (
            <div key={team._id} className="card flex flex-col">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{team.name}</div>
                    <div className="text-xs text-slate-400">
                      Owner: {team.owner?.firstName} {team.owner?.lastName}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {team.isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {team.isPublic ? 'Public' : 'Private'}
                </span>
              </div>
              {team.description && (
                <p className="mb-3 line-clamp-3 text-sm text-slate-600">{team.description}</p>
              )}
              {team.skills?.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1">
                  {team.skills.map((s: string) => (
                    <span key={s} className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-700">
                      {s}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <span className="text-xs text-slate-400">
                  {(team.members?.length || 0) + (team.mentors?.length || 0) + 1} people
                </span>
                {member ? (
                  <span className="text-xs font-semibold text-emerald-600">Joined</span>
                ) : (
                  <button
                    className="btn-primary text-xs"
                    disabled={join.isPending}
                    onClick={() => join.mutate(team._id)}
                  >
                    Join
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
