import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindGuard — Student Wellness Tracker',
  description:
    'An empathetic AI companion that helps students track and improve mental well-being during high-stakes exams.',
};

/**
 * Render dynamically so the per-request nonce set by `middleware.ts` is stamped
 * onto Next's inline scripts. Statically prerendered pages cannot carry a
 * per-request nonce, which breaks the strict nonce-based CSP on Vercel
 * (inline-script CSP violation). Dynamic rendering resolves it.
 */
export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
            <Link href="/" className="flex items-center gap-3">
              <span aria-hidden="true" className="text-2xl">
                🛡️
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  MindGuard
                </h1>
                <p className="text-sm text-slate-600">
                  Your private AI wellness companion for exam season
                </p>
              </div>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-1 text-sm font-medium">
              <Link href="/" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                Home
              </Link>
              <Link href="/guide" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                Guide
              </Link>
              <Link href="/about" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                About
              </Link>
              <Link href="/faq" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                FAQ
              </Link>
            </nav>
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-6xl px-4 py-6">
          <noscript>
            <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              MindGuard needs JavaScript enabled to journal, chat, and view your
              wellness trends. Please enable JavaScript to continue.
            </p>
          </noscript>
          {children}
        </main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs text-slate-500">
          <nav aria-label="Footer" className="mb-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link href="/guide" className="hover:text-slate-800 hover:underline">Guide</Link>
            <Link href="/about" className="hover:text-slate-800 hover:underline">About</Link>
            <Link href="/faq" className="hover:text-slate-800 hover:underline">FAQ</Link>
            <Link href="/privacy" className="hover:text-slate-800 hover:underline">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-800 hover:underline">Terms</Link>
          </nav>
          MindGuard is a supportive tool, not a substitute for professional
          care. In an emergency, contact a helpline immediately.
        </footer>
      </body>
    </html>
  );
}
