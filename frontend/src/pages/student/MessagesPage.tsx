import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useSocket } from '../../hooks/useSocket';
import {
  getSocket,
  joinConversation,
  leaveConversation,
  sendMessageSocket,
  emitTyping,
  emitMarkRead,
} from '../../services/socket';

export default function MessagesPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const { connected } = useSocket();
  const [activeId, setActiveId] = useState<string>('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [liveMessages, setLiveMessages] = useState<any[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => (await api.get('/collaboration/conversations')).data.data,
  });

  const { data: requests } = useQuery({
    queryKey: ['my-requests-for-chat'],
    queryFn: async () => (await api.get('/mentorship/requests')).data.data,
  });

  const partners = useMemo(() => {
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
    return Array.from(new Map(list.map((p) => [p.id, p])).values());
  }, [requests, user?.role]);

  const selected = activeId || conversations?.[0]?._id || '';

  const { data: messages } = useQuery({
    queryKey: ['messages', selected],
    enabled: Boolean(selected),
    queryFn: async () =>
      (await api.get(`/collaboration/conversations/${selected}/messages`)).data.data,
  });

  // Merge server history + live socket messages
  const displayMessages = useMemo(() => {
    const map = new Map<string, any>();
    for (const m of messages || []) map.set(String(m._id), m);
    for (const m of liveMessages) {
      if (String(m.conversation) === String(selected) || !m.conversation) {
        map.set(String(m._id), m);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages, liveMessages, selected]);

  useEffect(() => {
    if (!activeId && conversations?.length) setActiveId(conversations[0]._id);
  }, [conversations, activeId]);

  // Join/leave conversation rooms + listen for realtime events
  useEffect(() => {
    if (!selected || !connected) return;
    joinConversation(selected);
    setLiveMessages([]);

    const s = getSocket();
    if (!s) return;

    const onNew = (msg: any) => {
      const convId = String(msg.conversation || msg.conversationId || '');
      if (convId && convId !== String(selected)) {
        // refresh conversation list for badges
        qc.invalidateQueries({ queryKey: ['conversations'] });
        return;
      }
      setLiveMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
        return [...prev, msg];
      });
      qc.invalidateQueries({ queryKey: ['conversations'] });
      // mark read for incoming
      if (String(msg.sender?._id || msg.sender) !== String(user?.id) && msg._id) {
        emitMarkRead(selected, [msg._id]);
      }
    };

    const onTyping = (payload: { userId: string; conversationId: string; isTyping?: boolean }) => {
      if (String(payload.conversationId) !== String(selected)) return;
      if (String(payload.userId) === String(user?.id)) return;
      setTypingUser(payload.isTyping === false ? null : payload.userId);
      if (payload.isTyping !== false) {
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setTypingUser(null), 2000);
      }
    };

    s.on('new_message', onNew);
    s.on('user_typing', onTyping);

    return () => {
      leaveConversation(selected);
      s.off('new_message', onNew);
      s.off('user_typing', onTyping);
    };
  }, [selected, connected, user?.id, qc]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [displayMessages.length, typingUser]);

  const startConversation = useMutation({
    mutationFn: async (participantId: string) => {
      const res = await api.post('/collaboration/conversations', { participantId });
      return res.data.data;
    },
    onSuccess: (conv) => {
      qc.invalidateQueries({ queryKey: ['conversations'] });
      if (conv?._id) setActiveId(conv._id);
      setPartnerId('');
      setError('');
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'Could not start conversation'),
  });

  const [sending, setSending] = useState(false);

  const onSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !text.trim() || sending) return;
    const content = text.trim();
    setText('');
    setSending(true);
    setError('');
    try {
      if (connected) {
        const res = await sendMessageSocket(selected, content);
        if (!res.success) {
          // fallback REST
          await api.post(`/collaboration/conversations/${selected}/messages`, { content });
          qc.invalidateQueries({ queryKey: ['messages', selected] });
        } else if (res.data) {
          setLiveMessages((prev) =>
            prev.some((m) => String(m._id) === String(res.data._id)) ? prev : [...prev, res.data]
          );
        }
      } else {
        await api.post(`/collaboration/conversations/${selected}/messages`, { content });
        qc.invalidateQueries({ queryKey: ['messages', selected] });
      }
      qc.invalidateQueries({ queryKey: ['conversations'] });
      emitTyping(selected, false);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to send');
      setText(content);
    } finally {
      setSending(false);
    }
  };

  const onType = (value: string) => {
    setText(value);
    if (selected && connected) emitTyping(selected, true);
  };

  const activeConv = conversations?.find((c: any) => c._id === selected);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Messages</h1>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            connected ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {connected ? '● Live (WebSocket)' : '○ Offline (REST fallback)'}
        </span>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</div>}

      <div className="mb-4 card">
        <label className="label">Start conversation with</label>
        <div className="flex flex-wrap gap-2">
          <select className="input max-w-xs" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
            <option value="">Select contact…</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            className="btn-primary text-xs"
            disabled={!partnerId || startConversation.isPending}
            onClick={() => startConversation.mutate(partnerId)}
          >
            {startConversation.isPending ? 'Opening…' : 'Open chat'}
          </button>
        </div>
        {!partners.length && (
          <p className="mt-2 text-xs text-slate-400">Contacts appear after a mentorship request is accepted.</p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="card p-2">
          <div className="mb-2 px-2 text-xs font-semibold uppercase text-slate-400">Conversations</div>
          {isLoading && <div className="px-2 text-sm text-slate-400">Loading…</div>}
          {!conversations?.length && !isLoading && (
            <div className="px-2 py-3 text-sm text-slate-500">No conversations yet.</div>
          )}
          <ul className="space-y-1">
            {conversations?.map((c: any) => {
              const others = (c.participants || []).filter((p: any) => String(p._id) !== String(user?.id));
              const label = others.map((p: any) => `${p.firstName} ${p.lastName}`).join(', ') || 'Conversation';
              return (
                <li key={c._id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(c._id)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                      selected === c._id ? 'bg-brand-50 text-brand-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="truncate font-medium">{label}</div>
                    <div className="text-xs text-slate-400">
                      {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleString() : 'No messages'}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="card flex h-[28rem] flex-col p-0">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
              Select or start a conversation
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 px-4 py-3 text-sm font-medium dark:border-slate-800">
                {(activeConv?.participants || [])
                  .filter((p: any) => String(p._id) !== String(user?.id))
                  .map((p: any) => `${p.firstName} ${p.lastName}`)
                  .join(', ') || 'Chat'}
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {displayMessages.map((m: any) => {
                  const mine = String(m.sender?._id || m.sender) === String(user?.id);
                  return (
                    <div
                      key={m._id}
                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                        mine
                          ? 'ml-auto bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {!mine && (
                        <div className="mb-0.5 text-xs opacity-70">
                          {m.sender?.firstName} {m.sender?.lastName}
                        </div>
                      )}
                      <div className="whitespace-pre-wrap">{m.content}</div>
                      <div className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-slate-400'}`}>
                        {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                      </div>
                    </div>
                  );
                })}
                {typingUser && (
                  <div className="text-xs italic text-slate-400">Someone is typing…</div>
                )}
                {!displayMessages.length && (
                  <div className="text-center text-sm text-slate-400">No messages yet. Say hello.</div>
                )}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={onSend} className="flex gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
                <input
                  className="input flex-1"
                  placeholder="Type a message…"
                  value={text}
                  onChange={(e) => onType(e.target.value)}
                />
                <button type="submit" className="btn-primary" disabled={sending || !text.trim()}>
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
