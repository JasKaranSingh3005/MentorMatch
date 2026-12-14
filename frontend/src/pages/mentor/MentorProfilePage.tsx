import { FormEvent, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export default function MentorProfilePage() {
  const qc = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ['mentor-profile'],
    queryFn: async () => (await api.get('/profiles/mentors/me')).data.data,
  });

  const [form, setForm] = useState({
    title: '',
    company: '',
    expertise: '',
    skills: '',
    industry: '',
    experienceYears: 0,
    bio: '',
  });

  useEffect(() => {
    if (profile) {
      setForm({
        title: profile.title || '',
        company: profile.company || '',
        expertise: (profile.expertise || []).join(', '),
        skills: (profile.skills || []).join(', '),
        industry: (profile.industry || []).join(', '),
        experienceYears: profile.experienceYears || 0,
        bio: profile.bio || '',
      });
    }
  }, [profile]);

  const mutation = useMutation({
    mutationFn: async (body: any) => api.put('/profiles/mentors/me', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mentor-profile'] }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
    mutation.mutate({
      title: form.title,
      company: form.company,
      expertise: split(form.expertise),
      skills: split(form.skills),
      industry: split(form.industry),
      experienceYears: Number(form.experienceYears),
      bio: form.bio,
    });
  };

  if (isLoading) return <div>Loading…</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold">Mentor profile</h1>
      <form onSubmit={onSubmit} className="card space-y-4">
        <div>
          <label className="label">Title</label>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">Company</label>
          <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        </div>
        <div>
          <label className="label">Expertise (comma-separated)</label>
          <input className="input" value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} />
        </div>
        <div>
          <label className="label">Skills</label>
          <input className="input" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
        </div>
        <div>
          <label className="label">Industry</label>
          <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
        </div>
        <div>
          <label className="label">Years of experience</label>
          <input
            className="input"
            type="number"
            min={0}
            value={form.experienceYears}
            onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea className="input min-h-[120px]" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}
