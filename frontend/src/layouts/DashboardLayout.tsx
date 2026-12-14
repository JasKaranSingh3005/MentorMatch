import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Target,
  User,
  LogOut,
  ClipboardList,
  Bot,
  BarChart3,
  Search,
  Calendar,
  Link2,
  Star,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import NotificationBell from '../components/common/NotificationBell';
import ThemeToggle from '../components/common/ThemeToggle';
import Logo from '../components/common/Logo';
import clsx from 'clsx';

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard };
type NavGroup = { heading?: string; items: NavItem[] };

const studentNav: NavGroup[] = [
  {
    items: [
      { to: '/app/student', label: 'Overview', icon: LayoutDashboard },
      { to: '/app/student/discover', label: 'Find mentors', icon: Search },
      { to: '/app/student/requests', label: 'Requests', icon: ClipboardList },
    ],
  },
  {
    heading: 'Your plan',
    items: [
      { to: '/app/student/plans', label: 'Plans', icon: Target },
      { to: '/app/student/progress', label: 'Progress', icon: BarChart3 },
      { to: '/app/student/assistant', label: 'Career assistant', icon: Bot },
    ],
  },
  {
    heading: 'Together',
    items: [
      { to: '/app/student/messages', label: 'Messages', icon: MessageSquare },
      { to: '/app/student/meetings', label: 'Meetings', icon: Calendar },
      { to: '/app/student/teams', label: 'Teams', icon: Users },
      { to: '/app/student/feedback', label: 'Feedback', icon: Star },
    ],
  },
];

const mentorNav: NavGroup[] = [
  {
    items: [
      { to: '/app/mentor', label: 'Overview', icon: LayoutDashboard },
      { to: '/app/mentor/requests', label: 'Requests', icon: ClipboardList },
    ],
  },
  {
    heading: 'Mentees',
    items: [
      { to: '/app/mentor/plans', label: 'Plans', icon: Target },
      { to: '/app/mentor/progress', label: 'Progress', icon: BarChart3 },
      { to: '/app/mentor/resources', label: 'Resources', icon: Link2 },
    ],
  },
  {
    heading: 'Together',
    items: [
      { to: '/app/mentor/messages', label: 'Messages', icon: MessageSquare },
      { to: '/app/mentor/meetings', label: 'Meetings', icon: Calendar },
      { to: '/app/mentor/teams', label: 'Teams', icon: Users },
      { to: '/app/mentor/feedback', label: 'Feedback', icon: Star },
    ],
  },
];

const adminNav: NavGroup[] = [
  {
    items: [
      { to: '/app/admin', label: 'Analytics', icon: BarChart3 },
      { to: '/app/admin/users', label: 'Users', icon: Users },
    ],
  },
];

export default function DashboardLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const groups = user?.role === 'mentor' ? mentorNav : user?.role === 'admin' ? adminNav : studentNav;
  const profilePath = user?.role === 'mentor' ? '/app/mentor/profile' : user?.role === 'student' ? '/app/student/profile' : null;
  const displayName = user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || '?';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const Sidebar = (
    <>
      <div className="flex h-16 items-center justify-between gap-2 px-5">
        <Link to="/app" onClick={() => setMobileOpen(false)} aria-label="MentorMatch overview">
          <Logo />
        </Link>
        <button
          type="button"
          className="rounded-md p-2 text-slate-500 hover:bg-slate-200/60 lg:hidden dark:hover:bg-slate-800"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4" aria-label="App">
        {groups.map((group, gi) => (
          <div key={group.heading ?? gi} className="flex flex-col gap-0.5">
            {group.heading && <div className="eyebrow mb-1.5 px-3 text-[11px]">{group.heading}</div>}
            {group.items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to.endsWith('/student') || to.endsWith('/mentor') || to.endsWith('/admin')}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-slate-900 font-medium text-slate-50 dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 border-t border-slate-200 p-3 dark:border-slate-800">
        {profilePath ? (
          <Link
            to={profilePath}
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <Avatar initials={initials} />
            <UserMeta name={displayName} role={user?.role} />
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3 p-1.5">
            <Avatar initials={initials} />
            <UserMeta name={displayName} role={user?.role} />
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-md p-2 text-slate-500 hover:bg-slate-200/60 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-slate-50"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-slate-100 lg:flex dark:border-slate-800 dark:bg-slate-900">
        {Sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-slate-100 dark:bg-slate-900">
            {Sidebar}
          </aside>
        </div>
      )}

      <main className="flex min-h-screen flex-1 flex-col lg:ml-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-8">
          <button
            type="button"
            className="rounded-md p-2 text-slate-600 hover:bg-slate-200/60 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <NotificationBell />
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function Avatar({ initials }: { initials: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-slate-50 dark:bg-brand-300 dark:text-brand-950">
      {initials}
    </span>
  );
}

function UserMeta({ name, role }: { name?: string; role?: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{name}</span>
      <span className="text-xs capitalize text-slate-500">{role}</span>
    </span>
  );
}
