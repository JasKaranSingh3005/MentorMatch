import { FormEvent, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export default function StudentProfilePage() {
  const qc = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: async () => (await api.get('/profiles/students/me')).data.data,
  });

  const [form, setForm] = useState({
    skills: '',
    interests: '',
    careerGoals: '',
    learningGoals: '',
    skillGaps: '',
    preferredIndustry: '',
    preferredMentorshipStyle: '',
    bio: '',
  });

  useEffect(() => {
    if (profile) {
      setForm({
        skills: (profile.skills || []).join(', '),
        interests: (profile.interests || []).join(', '),
        careerGoals: (profile.careerGoals || []).join(', '),
        learningGoals: (profile.learningGoals || []).join(', '),
        skillGaps: (profile.skillGaps || []).join(', '),
        preferredIndustry: (profile.preferredIndustry || []).join(', '),
        preferredMentorshipStyle: profile.preferredMentorshipStyle || '',
        bio: profile.bio || '',
      });
    }
  }, [profile]);

  const mutation = useMutation({
    mutationFn: async (body: any) => api.put('/profiles/students/me', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['student-profile'] }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const split = (s: string) =>
      s
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
    mutation.mutate({
      skills: split(form.skills),
      interests: split(form.interests),
      careerGoals: split(form.careerGoals),
      learningGoals: split(form.learningGoals),
      skillGaps: split(form.skillGaps),
      preferredIndustry: split(form.preferredIndustry),
      preferredMentorshipStyle: form.preferredMentorshipStyle,
      bio: form.bio,
    });
  };

  if (isLoading) return <div className="text-slate-500">Loading profile…</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold">Your profile</h1>
      <form onSubmit={onSubmit} className="card space-y-4">
        {(
          [
            ['skills', 'Skills (comma-separated)'],
            ['interests', 'Interests'],
            ['careerGoals', 'Career goals'],
            ['learningGoals', 'Learning goals'],
            ['skillGaps', 'Skill gaps'],
            ['preferredIndustry', 'Preferred industries'],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="label">{label}</label>
            <input className="input" value={(form as any)[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </div>
        ))}
        <div>
          <label className="label">Mentorship style</label>
          <select
            className="input"
            value={form.preferredMentorshipStyle}
            onChange={(e) => setForm({ ...form, preferredMentorshipStyle: e.target.value })}
          >
            <option value="">Select…</option>
            <option value="structured">Structured</option>
            <option value="flexible">Flexible</option>
            <option value="project-based">Project-based</option>
            <option value="career-guidance">Career guidance</option>
            <option value="technical-deep-dive">Technical deep-dive</option>
          </select>
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea className="input min-h-[100px]" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : 'Save profile'}
        </button>
        {mutation.isSuccess && <span className="ml-3 text-sm text-green-600">Saved</span>}
      </form>
    </div>
  );
}
