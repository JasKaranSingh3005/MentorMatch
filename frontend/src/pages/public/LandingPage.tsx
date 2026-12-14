import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';

const planWeeks = [
  { week: 'Wk 1', title: 'Audit your resume against 3 real job posts', done: true },
  { week: 'Wk 2', title: 'Ship a small project using the stack they hire for', done: true },
  { week: 'Wk 3', title: 'Mock system-design interview with Priya', done: false },
];

const steps = [
  {
    title: 'Tell us where you’re headed',
    body: 'Skills you have, skills you’re missing, the kind of role you want. Takes about five minutes.',
  },
  {
    title: 'Get three mentors, with reasons',
    body: 'Each suggestion shows the skills you share, the gaps they can cover, and when they’re free. You pick who to ask.',
  },
  {
    title: 'Work from an actual plan',
    body: 'Once a mentor says yes, you get a week-by-week plan with milestones. They can edit it; you tick things off.',
  },
];

export default function LandingPage() {
  return (
    <div>
      <Hero />
      <HowItWorks />
      <TwoSides />
      <ClosingCta />
    </div>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 md:grid-cols-12 md:items-center md:pt-20">
      <div className="animate-slide-up md:col-span-6">
        <p className="eyebrow mb-5">For students &amp; early-career people</p>
        <h1 className="text-balance font-display text-4xl font-semibold leading-[1.05] text-slate-950 sm:text-5xl lg:text-6xl dark:text-slate-50">
          Good careers are rarely figured out <span className="marker">alone.</span>
        </h1>
        <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-slate-600 dark:text-slate-400">
          MentorMatch pairs you with someone who&apos;s already done the job you want — then turns that
          conversation into a plan you can actually follow.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/register" className="btn-primary px-5 py-3 text-base">
            Find a mentor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/register" className="btn-secondary px-5 py-3 text-base">
            I want to mentor
          </Link>
        </div>
      </div>

      <div className="relative md:col-span-6">
        <img
          src="/images/mentor-session.png"
          alt="A senior engineer walks a student through handwritten notes at a desk"
          className="aspect-[4/5] w-full rounded-lg object-cover sm:aspect-[5/4] md:aspect-[4/5]"
        />
        <PlanNote />
      </div>
    </section>
  );
}

function PlanNote() {
  return (
    <div
      className="animate-slide-up absolute -bottom-8 left-4 right-4 rounded-lg border border-slate-200 bg-white p-4 shadow-[0_12px_32px_-12px_rgba(20,21,19,0.35)] sm:left-auto sm:right-6 sm:w-80 md:-left-10 md:right-auto dark:border-slate-700 dark:bg-slate-900"
      style={{ animationDelay: '180ms' }}
    >
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-950 dark:text-slate-50">Backend role · 8-week plan</span>
        <span className="text-xs text-slate-500">2 of 8</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {planWeeks.map((w) => (
          <li key={w.week} className="flex items-start gap-3 text-sm">
            <span
              className={
                w.done
                  ? 'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-brand-600 text-slate-50'
                  : 'mt-0.5 h-4 w-4 shrink-0 rounded-sm border border-slate-300 dark:border-slate-600'
              }
              aria-hidden="true"
            >
              {w.done && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            <span className="w-9 shrink-0 font-mono text-xs leading-5 text-slate-400">{w.week}</span>
            <span
              className={
                w.done ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-800 dark:text-slate-200'
              }
            >
              {w.title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HowItWorks() {
  return (
    <section className="border-t border-slate-200 dark:border-slate-800">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="eyebrow mb-3">How it works</p>
          <h2 className="text-balance text-3xl font-semibold text-slate-950 dark:text-slate-50">
            From &ldquo;I don&apos;t know who to ask&rdquo; to week one.
          </h2>
        </div>
        <ol className="flex flex-col md:col-span-8">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="grid grid-cols-[3rem_1fr] gap-4 border-b border-slate-200 py-6 first:pt-0 last:border-0 dark:border-slate-800"
            >
              <span className="font-display text-2xl font-semibold text-brand-600 dark:text-brand-300">{i + 1}</span>
              <div>
                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-50">{s.title}</h3>
                <p className="mt-1.5 max-w-lg leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function TwoSides() {
  const sides = [
    {
      who: 'If you’re a student',
      points: [
        'Mentor suggestions that explain themselves',
        'A plan with milestones, not vague advice',
        'A career assistant that knows your profile',
        'Messages and meetings in one place',
      ],
      cta: 'Create a student profile',
    },
    {
      who: 'If you’re a mentor',
      points: [
        'Only requests that fit what you know',
        'A drafted plan you can edit, not write from scratch',
        'See how each mentee is progressing',
        'Share resources once, reuse them',
      ],
      cta: 'Offer your time',
    },
  ];

  return (
    <section className="bg-slate-100 dark:bg-slate-900">
      <div className="mx-auto grid max-w-6xl gap-px overflow-hidden px-5 py-20 md:grid-cols-2 md:gap-16">
        {sides.map((side) => (
          <div key={side.who} className="flex flex-col gap-5 py-6 md:py-0">
            <h2 className="text-2xl font-semibold text-slate-950 dark:text-slate-50">{side.who}</h2>
            <ul className="flex flex-col gap-3">
              {side.points.map((p) => (
                <li key={p} className="flex gap-3 leading-relaxed text-slate-700 dark:text-slate-300">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-2 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-700 dark:text-brand-300"
            >
              {side.cta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="bg-brand-600 text-slate-50 dark:bg-brand-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between">
        <h2 className="max-w-xl text-balance text-3xl font-semibold sm:text-4xl">
          The best time to ask for help was last year. The second best is today.
        </h2>
        <Link
          to="/register"
          className="btn shrink-0 bg-marker-400 px-6 py-3 text-base text-slate-950 hover:bg-marker-300"
        >
          Get started
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
