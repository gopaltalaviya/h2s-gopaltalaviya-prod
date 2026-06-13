/**
 * @fileoverview Data-access layer (barrel). The implementation is split by
 * domain under `./repos/*` for single-responsibility files; this module
 * re-exports the public API so callers import from one stable path.
 *
 * Every statement is parameterized (no SQL injection), every read is scoped by
 * `studentId`, and rows are re-validated through zod on read (Zero-Trust).
 */
export { emailExists, findStudentForAuth, createStudent } from './repos/students';
export {
  createEntry,
  getEntry,
  updateEntryAnalysis,
  listEntries,
  recentEntries,
  countEntries,
  countAllEntries,
  detectDowntrend,
} from './repos/entries';
export { computeAnalyticsScoped } from './repos/analytics';
export { createFeedback } from './repos/feedback';
export { createNotification, listNotifications } from './repos/notifications';
export {
  createConversation,
  getConversation,
  addMessage,
  listMessages,
} from './repos/chat';
export { exportStudentData, deleteStudentData } from './repos/gdpr';
