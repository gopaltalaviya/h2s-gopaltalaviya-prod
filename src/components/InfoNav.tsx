/**
 * @fileoverview Shared nav + footer for the static info pages (guide, about,
 * faq, privacy, terms). Self-contained and presentational — imports nothing
 * from `lib/**` and is NOT mounted in the shared root layout, so it cannot
 * clash with concurrent header/theme work elsewhere.
 */
import Link from 'next/link';

interface NavLink {
  readonly href: string;
  readonly label: string;
}

const LINKS: readonly NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/guide', label: 'Guide' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

/** Top navigation bar with the current page highlighted. */
export function InfoNav({ current }: { current: string }) {
  return (
    <nav
      aria-label="Site navigation"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-3 shadow-sm backdrop-blur"
    >
      <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
        <span aria-hidden="true" className="text-xl">🛡️</span>
        MindGuard
      </Link>
      <ul className="flex flex-wrap items-center gap-1 text-sm font-medium">
        {LINKS.filter((l) => l.label !== 'Home').map((l) => {
          const active = l.href === current;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={
                  active
                    ? 'rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800'
                    : 'rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }
              >
                {l.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/"
            className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-3 py-1.5 font-semibold text-white shadow-sm hover:from-emerald-600 hover:to-teal-700"
          >
            Start
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** Cross-link footer shown at the bottom of every info page. */
export function InfoFooter() {
  return (
    <footer className="mt-4 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-slate-800 hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 mx-auto max-w-xl">
        MindGuard is a supportive, educational peer-companion — not a substitute
        for professional clinical care. In an emergency, contact a helpline or
        local emergency services immediately.
      </p>
    </footer>
  );
}

/** Shared page shell: calming gradient backdrop + centered content column. */
export function InfoPageShell({
  current,
  title,
  intro,
  children,
}: {
  current: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-8">
      <InfoNav current={current} />
      <section
        aria-labelledby="page-title"
        className="overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-sky-50 to-indigo-50 p-8 shadow-sm"
      >
        <h1 id="page-title" className="text-3xl font-bold leading-tight text-slate-900">
          {title}
        </h1>
        {intro && (
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
            {intro}
          </p>
        )}
      </section>
      <div className="space-y-6">{children}</div>
      <InfoFooter />
    </div>
  );
}

/** A titled content card used throughout the info pages. */
export function InfoCard({
  id,
  heading,
  children,
}: {
  id?: string;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id ? `${id}-h` : undefined}
      className="rounded-2xl border border-slate-200 bg-white p-6"
    >
      <h2 id={id ? `${id}-h` : undefined} className="text-lg font-semibold text-slate-900">
        {heading}
      </h2>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
        {children}
      </div>
    </section>
  );
}
