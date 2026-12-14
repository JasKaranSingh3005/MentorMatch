import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import AuthShell, { FormError } from '../../components/common/AuthShell';

const demoAccounts = [
  { role: 'Student', email: 'student@demo.com' },
  { role: 'Mentor', email: 'mentor@demo.com' },
  { role: 'Admin', email: 'admin@demo.com' },
];

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [email, setEmail] = useState('student@demo.com');
  const [password, setPassword] = useState('Demo1234!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/app');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back."
      subtitle="Pick up where you left off."
      aside={
        <figure className="flex h-full flex-col justify-center border-l border-slate-200 pl-12 dark:border-slate-800">
          <blockquote className="text-balance font-display text-2xl font-medium leading-snug text-slate-800 dark:text-slate-200">
            &ldquo;Tell me what you&apos;ve tried, and I&apos;ll tell you what I&apos;d try next.&rdquo;
          </blockquote>
          <figcaption className="mt-4 text-sm text-slate-500">The whole idea, in one sentence.</figcaption>
        </figure>
      }
    >
      <FormError message={error} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className="btn-primary mt-2 w-full py-3" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
        New here?{' '}
        <Link
          to="/register"
          className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-700 dark:text-brand-300"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-10 border-t border-dashed border-slate-300 pt-5 dark:border-slate-700">
        <p className="eyebrow mb-3">Try a demo account · password Demo1234!</p>
        <div className="flex flex-wrap gap-2">
          {demoAccounts.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword('Demo1234!');
              }}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                email === a.email
                  ? 'border-slate-900 bg-slate-900 text-slate-50 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                  : 'border-slate-300 text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-300'
              }`}
            >
              {a.role}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
