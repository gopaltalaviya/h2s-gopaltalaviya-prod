/** @fileoverview Students repository: account creation + credential lookup. */
import { randomUUID } from 'node:crypto';
import { get, run } from './shared';
import type { Identity } from '../../domain/schemas';

interface StudentAuthRow {
  id: string;
  display_name: string;
  email: string;
  password_hash: string | null;
}

export interface StudentCredential extends Identity {
  passwordHash: string | null;
}

export function emailExists(email: string): boolean {
  return Boolean(get<{ id: string }>('SELECT id FROM students WHERE email = ?', email));
}

/** Returns the account + its password hash for credential verification. */
export function findStudentForAuth(email: string): StudentCredential | null {
  const row = get<StudentAuthRow>(
    'SELECT id, display_name, email, password_hash FROM students WHERE email = ?',
    email,
  );
  return row
    ? {
        studentId: row.id,
        displayName: row.display_name,
        email: row.email,
        passwordHash: row.password_hash,
      }
    : null;
}

/** Create a new account with a pre-hashed password. */
export function createStudent(
  displayName: string,
  email: string,
  passwordHash: string,
): Identity {
  const id = randomUUID();
  run(
    'INSERT INTO students (id, created_at, display_name, email, password_hash) VALUES (?,?,?,?,?)',
    id,
    new Date().toISOString(),
    displayName,
    email,
    passwordHash,
  );
  return { studentId: id, displayName, email };
}
