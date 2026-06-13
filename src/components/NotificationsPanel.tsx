import type { Notification } from '@/lib/domain/schemas';

const KIND_ICON: Record<Notification['kind'], string> = {
  'urgent-checkin': '🚨',
  'high-risk': '⚠️',
  'feedback-received': '💬',
  'downtrend-alert': '📉',
  security: '🛡️',
  system: 'ℹ️',
};

export function NotificationsPanel({
  notifications,
}: {
  notifications: Notification[];
}) {
  return (
    <section
      aria-labelledby="notif-heading"
      className="rounded-lg border border-slate-200 bg-white p-5"
    >
      <h2 id="notif-heading" className="text-lg font-semibold">
        Activity &amp; alerts
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Asynchronous, non-blocking notifications from the wellness engine.
      </p>
      {notifications.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No activity yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {notifications.map((n) => (
            <li key={n.id} className="flex gap-2 text-sm">
              <span aria-hidden="true">{KIND_ICON[n.kind]}</span>
              <span className="text-slate-700">{n.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
