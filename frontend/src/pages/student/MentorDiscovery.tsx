import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Loader2, Star } from 'lucide-react';
import api from '../../services/api';

export default function MentorDiscovery() {
  const qc = useQueryClient();
  const [message, setMessage] = useState('I would like mentorship focused on my skill gaps and career goals.');
  const [requesting, setRequesting] = useState<string | null>(null);

  const { data: matches, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['matches'],
    queryFn: async () => (await api.get('/matching?limit=3')).data.data,
    enabled: false,
  });

  const requestMutation = useMutation({
    mutationFn: async (payload: { mentorId: string; message: string; matchScore: number }) =>
      api.post('/mentorship/requests', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-requests'] });
      setRequesting(null);
    },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">AI Mentor Discovery</h1>
          <p className="text-slate-500">Top matches based on skills, goals, industry, and availability</p>
        </div>
        <button className="btn-primary" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isFetching ? 'Matching…' : 'Find mentors'}
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {(error as any).response?.data?.message || 'Could not load matches. Complete your profile first.'}
        </div>
      )}

      {!matches && !isLoading && (
        <div className="card text-center text-slate-500">
          Click <strong>Find mentors</strong> to run the hybrid matching engine on your profile.
        </div>
      )}

      <div className="space-y-4">
        {matches?.map((m: any) => (
          <div key={m.mentorId} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700">
                    {m.mentor.name?.charAt(0)}
                  </div>
                  <div>
                    <h2 className="font-semibold">{m.mentor.name}</h2>
                    <p className="text-sm text-slate-500">
                      {m.mentor.title}
                      {m.mentor.company ? ` · ${m.mentor.company}` : ''} · {m.mentor.experienceYears}y exp
                    </p>
                    {m.averageRating != null && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {m.averageRating}
                        <span className="text-slate-400">({m.ratingCount} reviews)</span>
                      </p>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{m.compatibilityExplanation}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.sharedSkills?.slice(0, 6).map((s: string) => (
                    <span key={s} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700 dark:bg-brand-900/40">
                      {s}
                    </span>
                  ))}
                </div>
                {m.identifiedSkillGaps?.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Skill focus: {m.identifiedSkillGaps.slice(0, 4).join(', ')}
                  </p>
                )}
                <ul className="mt-2 list-inside list-disc text-xs text-slate-500">
                  {m.reasons?.map((r: string) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-600">{m.matchPercentage}%</div>
                <div className="text-xs text-slate-400">match</div>
                <button
                  className="btn-primary mt-3"
                  disabled={requestMutation.isPending && requesting === m.mentorId}
                  onClick={() => {
                    setRequesting(m.mentorId);
                    requestMutation.mutate({
                      mentorId: m.mentorId,
                      message,
                      matchScore: m.matchPercentage,
                    });
                  }}
                >
                  Request mentorship
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {matches?.length > 0 && (
        <div className="mt-6 card">
          <label className="label">Request message</label>
          <textarea className="input min-h-[80px]" value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
      )}
    </div>
  );
}
