import type {
  RiskLevel,
  Sentiment,
  StressCategory,
} from '@/lib/domain/schemas';

/**
 * Presentation metadata. Every status carries an ICON + TEXT label so meaning is
 * never conveyed by colour alone (WCAG 1.4.1). Colours are AA-contrast tokens.
 */

export interface DisplayMeta {
  label: string;
  icon: string;
  className: string;
}

export const RISK_DISPLAY: Record<RiskLevel, DisplayMeta> = {
  low: { label: 'Low', icon: '🟢', className: 'bg-emerald-100 text-emerald-900' },
  medium: { label: 'Medium', icon: '🟡', className: 'bg-amber-100 text-amber-900' },
  high: { label: 'High', icon: '🟠', className: 'bg-orange-100 text-orange-900' },
  urgent: { label: 'Critical', icon: '🔴', className: 'bg-red-100 text-red-900' },
};

export const SENTIMENT_DISPLAY: Record<Sentiment, DisplayMeta> = {
  negative: { label: 'Negative', icon: '▼', className: 'bg-red-100 text-red-900' },
  neutral: { label: 'Neutral', icon: '◆', className: 'bg-slate-100 text-slate-800' },
  positive: { label: 'Positive', icon: '▲', className: 'bg-emerald-100 text-emerald-900' },
};

export const CATEGORY_DISPLAY: Record<StressCategory, DisplayMeta> = {
  'academic-pressure': { label: 'Academic pressure', icon: '📚', className: 'bg-indigo-100 text-indigo-900' },
  'exam-anxiety': { label: 'Exam anxiety', icon: '📝', className: 'bg-violet-100 text-violet-900' },
  'self-doubt': { label: 'Self-doubt', icon: '🪞', className: 'bg-sky-100 text-sky-900' },
  burnout: { label: 'Burnout', icon: '🔥', className: 'bg-rose-100 text-rose-900' },
  'sleep-deprivation': { label: 'Sleep deprivation', icon: '🌙', className: 'bg-blue-100 text-blue-900' },
  'social-isolation': { label: 'Social isolation', icon: '🫂', className: 'bg-teal-100 text-teal-900' },
  other: { label: 'Other', icon: '💬', className: 'bg-slate-100 text-slate-800' },
};
