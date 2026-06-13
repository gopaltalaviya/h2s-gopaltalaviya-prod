/** @fileoverview Feedback repository: the Reviews/Feedback pipeline. */
import { randomUUID } from 'node:crypto';
import { run } from './shared';
import { FeedbackSchema, type Feedback, type FeedbackRequest } from '../../domain/schemas';

export function createFeedback(request: FeedbackRequest): Feedback {
  const feedback: Feedback = FeedbackSchema.parse({
    ...request,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  });
  run(
    `INSERT INTO feedback (id, created_at, entry_id, helpful, rating, comment)
     VALUES (@id, @createdAt, @entryId, @helpful, @rating, @comment)`,
    {
      id: feedback.id,
      createdAt: feedback.createdAt,
      entryId: feedback.entryId,
      helpful: feedback.helpful ? 1 : 0,
      rating: feedback.rating,
      comment: feedback.comment ?? null,
    },
  );
  return feedback;
}
