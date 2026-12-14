import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';

export default function StudentRequests() {
  const { data: requests, isLoading } = useQuery({
    queryKey: ['my-requests'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  if (isLoading) return <div>Loading…</div>;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Mentorship requests</h1>
      {!requests?.length && <div className="card text-slate-500">No requests yet. Discover mentors to get started.</div>}
      <div className="space-y-3">
        {requests?.map((r: any) => (
          <div key={r._id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-medium">
                Mentor: {r.mentor?.firstName} {r.mentor?.lastName}
              </div>
              <p className="text-sm text-slate-500">{r.message}</p>
              <div className="mt-1 text-xs text-slate-400">{new Date(r.createdAt).toLocaleString()}</div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                r.status === 'accepted'
                  ? 'bg-green-100 text-green-700'
                  : r.status === 'rejected'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {r.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
