import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindGuard — Student Wellness Tracker',
  description:
    'An empathetic AI companion that helps students track and improve mental well-being during high-stakes exams.',
};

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
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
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
          MindGuard is a supportive tool, not a substitute for professional
          care. In an emergency, contact a helpline immediately.
        </footer>
      </body>
    </html>
  );
}
