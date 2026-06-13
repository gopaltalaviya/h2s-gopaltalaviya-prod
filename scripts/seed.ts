/**
 * Seed script — `npm run db:seed`.
 *
 * Creates a demo student (demo@example.com) and fills their journal with sample
 * entries analysed by the deterministic engine. Identify in the app as
 * demo@example.com to see a fully populated dashboard, or use the in-app
 * "Load sample entries" button for any account.
 *
 * Uses relative imports (no path alias) so it runs cleanly under tsx.
 */
import { closeDb, getDb } from '../src/lib/server/db';
import { seedDemoStudent } from '../src/lib/server/seed';

function seed(): void {
  const db = getDb();
  db.exec(
    'DELETE FROM messages; DELETE FROM conversations; DELETE FROM feedback; DELETE FROM notifications; DELETE FROM entries; DELETE FROM students;',
  );

  const { email, password, count } = seedDemoStudent();
  console.log(`Seeded ${count} journal entries for ${email}.`);
  console.log(`Demo login →  email: ${email}   password: ${password}`);
  closeDb();
}

seed();
