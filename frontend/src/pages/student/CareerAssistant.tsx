import { FormEvent, useState } from 'react';
import api from '../../services/api';
import { Bot, Send } from 'lucide-react';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function CareerAssistant() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      content:
        'Hi! I am your MentorMatch career assistant. Ask about career paths, skill gaps, interview prep, or learning roadmaps. Guidance is AI-generated and should be validated with your mentor.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const next: Msg[] = [...messages, { role: 'user', content: input.trim() }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/career-assistant/chat', {
        messages: next.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages([...next, { role: 'assistant', content: data.data.reply }]);
    } catch {
      setMessages([
        ...next,
        { role: 'assistant', content: 'Sorry, I could not respond right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] max-w-3xl flex-col">
      <h1 className="mb-4 flex items-center gap-2 text-2xl font-bold">
        <Bot className="h-6 w-6 text-brand-600" /> Career AI Assistant
      </h1>
      <div className="card flex flex-1 flex-col overflow-hidden p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                m.role === 'user'
                  ? 'ml-auto bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          ))}
          {loading && <div className="text-sm text-slate-400">Thinking…</div>}
        </div>
        <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-700">
          <input
            className="input flex-1"
            placeholder="Ask about careers, skills, interviews…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
