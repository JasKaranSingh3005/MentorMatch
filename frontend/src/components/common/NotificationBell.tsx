import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  ClipboardList,
  Calendar,
  MessageSquare,
  Target,
  Sparkles,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { getSocket } from '../../services/socket';

const PANEL_WIDTH = 380;

type NotifMeta = {
  icon: typeof Bell;
  accent: string;
  badge: string;
  label: string;
};

function metaForType(type?: string): NotifMeta {
  const t = (type || '').toLowerCase();
  if (t.includes('plan_update') || t.includes('plan_mentor')) {
    return {
      icon: Target,
      accent: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
      badge: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-800',
      label: 'Plan',
    };
  }
  if (t.includes('mentorship') || t.includes('request')) {
    return {
      icon: ClipboardList,
      accent: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
      badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-800',
      label: 'Request',
    };
  }
  if (t.includes('meeting')) {
    return {
      icon: Calendar,
      accent: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
      badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800',
      label: 'Meeting',
    };
  }
  if (t.includes('message')) {
    return {
      icon: MessageSquare,
      accent: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
      badge: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800',
      label: 'Message',
    };
  }
  if (t.includes('plan')) {
    return {
      icon: Sparkles,
      accent: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
      badge: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-800',
      label: 'Plan',
    };
  }
  return {
    icon: Info,
    accent: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    badge: 'bg-slate-50 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    label: 'Update',
  };
}

function timeAgo(date: string | Date) {
  const d = new Date(date).getTime();
  const diff = Math.max(0, Date.now() - d);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export default function NotificationBell() {
  const qc = useQueryClient();
  const { connected } = useSocket();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; body?: string } | null>(null);
  const [coords, setCoords] = useState<{ top: number; right: number; maxHeight: number } | null>(
    null
  );
  const btnRef = useRef<HTMLButtonElement>(null);

  const { data, isFetching } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    refetchInterval: connected ? false : 20000,
  });

  useEffect(() => {
    const s = getSocket();
    if (!s || !connected) return;
    const onNotif = (n: any) => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      setToast({ title: n?.title || 'New notification', body: n?.body });
      setTimeout(() => setToast(null), 4500);
    };
    const onMsg = () => qc.invalidateQueries({ queryKey: ['conversations'] });
    s.on('notification', onNotif);
    s.on('message_notification', onMsg);
    return () => {
      s.off('notification', onNotif);
      s.off('message_notification', onMsg);
    };
  }, [connected, qc]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) {
      setCoords(null);
      return;
    }
    const place = () => {
      const rect = btnRef.current!.getBoundingClientRect();
      const margin = 12;
      const right = Math.max(margin, window.innerWidth - rect.right);
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const openBelow = spaceBelow >= 220 || spaceBelow >= spaceAbove;
      const maxHeight = Math.min(440, openBelow ? spaceBelow : spaceAbove);
      const top = openBelow ? rect.bottom + 10 : Math.max(margin, rect.top - maxHeight - 10);
      setCoords({ top, right, maxHeight: Math.max(200, maxHeight) });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  const markRead = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAll = useMutation({
    mutationFn: async () => api.post('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const unread = data?.unread || 0;
  const items = data?.notifications || [];

  const resolveLink = (link?: string) => {
    if (!link) return undefined;
    if (link.startsWith('/app')) return link;
    if (link.startsWith('/mentor') || link.startsWith('/student') || link.startsWith('/admin')) {
      return `/app${link}`;
    }
    return `/app${link.startsWith('/') ? link : `/${link}`}`;
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={btnRef}
        type="button"
        className="relative rounded-full p-2.5 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-pink-600 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-950">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && coords && (
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)} aria-hidden />
          <div
            className="fixed z-[110] flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl shadow-slate-900/10 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:shadow-black/40"
            style={{
              top: coords.top,
              right: coords.right,
              width: PANEL_WIDTH,
              maxHeight: coords.maxHeight,
            }}
          >
            {/* Header */}
            <div className="shrink-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-4 py-3 text-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold tracking-tight">Notifications</div>
                  <div className="text-[11px] text-white/80">
                    {unread ? `${unread} unread` : 'You are all caught up'}
                    {connected ? ' · Live' : ''}
                    {isFetching ? ' · Refreshing' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-white/25 disabled:opacity-50"
                  onClick={() => markAll.mutate()}
                  disabled={!unread || markAll.isPending}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              </div>
            </div>

            {/* List */}
            <ul className="min-h-0 flex-1 overflow-y-auto">
              {!items.length && (
                <li className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No notifications yet</p>
                  <p className="text-xs text-slate-400">Plan updates, requests, and meetings will show up here.</p>
                </li>
              )}
              {items.map((n: any) => {
                const meta = metaForType(n.type);
                const Icon = meta.icon;
                const to = resolveLink(n.link);
                return (
                  <li
                    key={n._id}
                    className={`border-b border-slate-100/80 transition last:border-0 dark:border-slate-800 ${
                      !n.isRead
                        ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                        : 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex gap-3 px-4 py-3">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.accent}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {!n.isRead && (
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" title="Unread" />
                          )}
                          <span className="ml-auto text-[10px] text-slate-400">{timeAgo(n.createdAt)}</span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {n.title}
                        </div>
                        <p className="mt-0.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {n.body}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {to && (
                            <Link
                              to={to}
                              className="inline-flex rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                              onClick={() => {
                                if (!n.isRead) markRead.mutate(n._id);
                                setOpen(false);
                              }}
                            >
                              Open
                            </Link>
                          )}
                          {!n.isRead && (
                            <button
                              type="button"
                              className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                              onClick={() => markRead.mutate(n._id)}
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[120] w-full max-w-sm animate-[slideUp_0.25s_ease-out] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{toast.title}</div>
              {toast.body && (
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{toast.body}</p>
              )}
            </div>
            <button
              type="button"
              className="ml-auto text-slate-400 hover:text-slate-600"
              onClick={() => setToast(null)}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
