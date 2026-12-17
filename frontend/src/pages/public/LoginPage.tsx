import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import AuthShell, { FormError } from '../../components/common/AuthShell';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        <div className="flex flex-col gap-6">
          <img
            src="/images/mentor-session.png"
            alt="A mentor and a student reviewing notes together"
            className="aspect-[4/5] w-full rounded-lg object-cover sm:aspect-[5/4] md:aspect-[4/5]"
          />
          <figure>
            <blockquote className="text-balance font-display text-xl font-medium leading-snug text-slate-800 sm:text-2xl dark:text-slate-200">
              &ldquo;Tell me what you&apos;ve tried, and I&apos;ll tell you what I&apos;d try next.&rdquo;
            </blockquote>
            <figcaption className="mt-3 text-sm text-slate-500">The whole idea, in one sentence.</figcaption>
          </figure>
        </div>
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
            placeholder="you@example.com"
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
    </AuthShell>
  );
}
