import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const sections = [
  {
    title: 'Mentor matching',
    body: 'We score every mentor on skill overlap, career interests, learning goals, industry, experience and availability. You see the top three, each with a match percentage, the skills you share, and the gaps they can help with — so you know why, not just who.',
  },
  {
    title: 'Mentorship plans',
    body: 'When a mentor accepts, a weekly plan is drafted with milestones and assignments. The mentor edits and publishes it; you work through it and mark things done. Either of you can request a change.',
  },
  {
    title: 'Career assistant',
    body: 'A chat that reads your profile and your active plan, useful for roadmaps, interview prep and resume feedback between sessions.',
  },
  {
    title: 'Messages, meetings, teams',
    body: 'Real-time chat, scheduled meetings, small group teams and shared files, so nothing lives in five different apps.',
  },
  {
    title: 'Progress and admin',
    body: 'Goals, milestones and dashboards for students and mentors. Admins get user management, analytics and audit logs.',
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
      <div className="grid gap-10 md:grid-cols-12">
        <header className="md:col-span-4">
          <p className="eyebrow mb-3">How it works</p>
          <h1 className="text-balance text-4xl font-semibold text-slate-950 dark:text-slate-50">
            What&apos;s inside <span className="marker">MentorMatch</span>
          </h1>
          <p className="mt-4 leading-relaxed text-slate-600 dark:text-slate-400">
            Matching gets you to the right person. Everything else is there to keep the mentorship going once the
            first call is over.
          </p>
          <Link to="/register" className="btn-primary mt-6">
            Create an account
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>
        <dl className="flex flex-col md:col-span-8">
          {sections.map((s) => (
            <div
              key={s.title}
              className="grid gap-2 border-t border-slate-200 py-7 sm:grid-cols-[12rem_1fr] sm:gap-8 dark:border-slate-800"
            >
              <dt className="font-display text-lg font-semibold text-slate-950 dark:text-slate-50">{s.title}</dt>
              <dd className="leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
