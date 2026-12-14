import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import AuthShell, { FormError } from '../../components/common/AuthShell';

const roleCopy = {
  student: { label: 'Student', hint: 'I’m looking for guidance' },
  mentor: { label: 'Mentor', hint: 'I want to give back' },
} as const;

export default function RegisterPage() {
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'student' as 'student' | 'mentor',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/app');
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free for students and mentors."
      aside={
        <img
          src="/images/mentor-session.png"
          alt="A mentor and a student reviewing notes together"
          className="aspect-[4/5] w-full rounded-lg object-cover"
        />
      }
    >
      <FormError message={error} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <fieldset>
          <legend className="label">I&apos;m joining as a</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['student', 'mentor'] as const).map((role) => {
              const active = form.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setForm({ ...form, role })}
                  className={`flex flex-col items-start rounded-md border px-3.5 py-3 text-left transition-colors ${
                    active
                      ? 'border-brand-600 bg-brand-50 dark:border-brand-300 dark:bg-brand-900/40'
                      : 'border-slate-300 hover:border-slate-500 dark:border-slate-700 dark:hover:border-slate-500'
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-950 dark:text-slate-50">{roleCopy[role].label}</span>
                  <span className="text-xs text-slate-500">{roleCopy[role].hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="reg-first">
              First name
            </label>
            <input
              id="reg-first"
              className="input"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
              autoComplete="given-name"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-last">
              Last name
            </label>
            <input
              id="reg-last"
              className="input"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              required
              autoComplete="family-name"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-email">
            Email
          </label>
          <input
            id="reg-email"
            className="input"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label" htmlFor="reg-password">
            Password
          </label>
          <input
            id="reg-password"
            className="input"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength={8}
            autoComplete="new-password"
            aria-describedby="reg-password-hint"
          />
          <p id="reg-password-hint" className="mt-1.5 text-xs text-slate-500">
            At least 8 characters.
          </p>
        </div>
        <button type="submit" className="btn-primary mt-2 w-full py-3" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-700 dark:text-brand-300"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
