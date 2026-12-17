import { Link, NavLink, Outlet } from 'react-router-dom';
import clsx from 'clsx';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-slate-50/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-5">
          <Link to="/" aria-label="MentorMatch home" className="min-w-0 shrink-0">
            <Logo compactOnXs />
          </Link>
          <nav className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm sm:gap-2" aria-label="Main">
            <NavLink
              to="/features"
              className={({ isActive }) =>
                clsx(
                  'hidden rounded-md px-3 py-2 font-medium transition-colors sm:inline-flex',
                  isActive
                    ? 'text-slate-950 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-50'
                )
              }
            >
              How it works
            </NavLink>
            <ThemeToggle />
            <Link to="/login" className="btn-ghost whitespace-nowrap px-2.5 sm:px-4">
              Log in
            </Link>
            <Link to="/register" className="btn-primary whitespace-nowrap px-3 sm:px-4">
              Join free
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-slate-500 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Logo />
            <p className="max-w-xs leading-relaxed">
              Mentorship with a plan attached. Built for students and the people who remember being one.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/features" className="hover:text-slate-900 dark:hover:text-slate-100">
              How it works
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-slate-100">
              Become a mentor
            </Link>
            <span>© {new Date().getFullYear()} MentorMatch</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
