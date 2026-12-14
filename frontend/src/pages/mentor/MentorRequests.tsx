import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function MentorRequests() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const { data: requests, isLoading } = useQuery({
    queryKey: ['mentor-requests'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  const respond = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'accepted' | 'rejected' }) => {
      const res = await api.patch(`/mentorship/requests/${id}`, { status });
      return res.data;
    },
    onSuccess: (data, vars) => {
      setError('');
      qc.invalidateQueries({ queryKey: ['mentor-requests'] });
      qc.invalidateQueries({ queryKey: ['mentor-plans'] });
      if (vars.status === 'accepted') {
        setInfo(
          data?.data?.plan
            ? 'Request accepted. A draft plan was created — open Plans to publish it.'
            : 'Request accepted. If no plan appears, use “Generate plan” on this request.'
        );
      } else {
        setInfo('Request declined.');
      }
    },
    onError: (err: any) => {
      setInfo('');
      setError(err?.response?.data?.message || err?.response?.data?.error || 'Failed to update request');
    },
  });

  const generatePlan = useMutation({
    mutationFn: async (requestId: string) => {
      const res = await api.post(`/mentorship/requests/${requestId}/generate-plan`);
      return res.data;
    },
    onSuccess: (data) => {
      setError('');
      setInfo(data?.message || 'Draft plan ready. Open Plans to publish.');
      qc.invalidateQueries({ queryKey: ['mentor-plans'] });
    },
    onError: (err: any) => {
      setInfo('');
      setError(err?.response?.data?.message || err?.response?.data?.error || 'Failed to generate plan');
    },
  });

  if (isLoading) return <div className="text-slate-500">Loading…</div>;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Incoming requests</h1>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>
      )}
      {info && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-200">
          <span>{info}</span>
          <button className="btn-primary text-xs" onClick={() => navigate('/app/mentor/plans')}>
            Go to Plans
          </button>
        </div>
      )}

      {!requests?.length && <div className="card text-slate-500">No requests yet.</div>}
      <div className="space-y-3">
        {requests?.map((r: any) => (
          <div key={r._id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-medium">
                  {r.student?.firstName} {r.student?.lastName}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{r.message}</p>
                {r.goals?.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">Goals: {r.goals.join(', ')}</p>
                )}
                {r.matchScore != null && (
                  <p className="mt-1 text-xs text-brand-600">Match score: {r.matchScore}%</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize dark:bg-slate-800">
                  {r.status}
                </span>
                {r.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      className="btn-primary text-xs"
                      disabled={respond.isPending}
                      onClick={() => {
                        setError('');
                        setInfo('');
                        respond.mutate({ id: r._id, status: 'accepted' });
                      }}
                    >
                      {respond.isPending ? 'Working…' : 'Accept'}
                    </button>
                    <button
                      className="btn-secondary text-xs"
                      disabled={respond.isPending}
                      onClick={() => {
                        setError('');
                        setInfo('');
                        respond.mutate({ id: r._id, status: 'rejected' });
                      }}
                    >
                      Decline
                    </button>
                  </div>
                )}
                {r.status === 'accepted' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn-primary text-xs"
                      disabled={generatePlan.isPending}
                      onClick={() => {
                        setError('');
                        setInfo('');
                        generatePlan.mutate(r._id);
                      }}
                    >
                      {generatePlan.isPending ? 'Generating…' : 'Generate plan'}
                    </button>
                    <button className="btn-secondary text-xs" onClick={() => navigate('/app/mentor/plans')}>
                      View plans
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
