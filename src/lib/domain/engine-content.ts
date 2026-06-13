import type { StressCategory } from './schemas';

/**
 * Reference content + keyword dictionaries for the deterministic engine.
 *
 * Kept SEPARATE from the engine logic so the classifier (`deterministic-engine.ts`)
 * stays small and focused, and so this support content can be reviewed, tuned, or
 * localised without touching control flow. This is reference data keyed to the
 * dynamically-detected state — not mock business data.
 */

export const CATEGORY_KEYWORDS: Record<
  Exclude<StressCategory, 'other'>,
  readonly string[]
> = {
  'academic-pressure': [
    'syllabus', 'deadline', 'marks', 'percentage', 'rank', 'score', 'grades',
    'backlog', 'portion', 'assignment', 'results', 'expectations', 'parents',
    'compare', 'topper', 'competition',
  ],
  'exam-anxiety': [
    'exam', 'test', 'paper', 'fear', 'panic', 'blank', 'forget', 'nervous',
    'anxious', 'anxiety', 'mock', 'cutoff', 'cant remember',
  ],
  'self-doubt': [
    'not good enough', 'fail', 'failure', 'stupid', 'worthless', 'doubt',
    'cant do', 'give up', 'hopeless', 'useless', 'never', 'inferior',
  ],
  burnout: [
    'tired', 'exhausted', 'drained', 'no energy', 'burnt out', 'burnout',
    'overwhelmed', 'cant focus', 'demotivated', 'monotonous', 'fatigue', 'numb',
  ],
  'sleep-deprivation': [
    'sleep', 'insomnia', 'awake', 'no rest', 'cant sleep', 'late night',
    'headache', 'restless', '3am', 'sleepless',
  ],
  'social-isolation': [
    'alone', 'lonely', 'no friends', 'isolated', 'nobody', 'withdrawn',
    'avoid people', 'no one understands', 'left out',
  ],
};

export const NEGATIVE_WORDS: readonly string[] = [
  'stress', 'stressed', 'anxious', 'fear', 'sad', 'cry', 'crying', 'hopeless',
  'fail', 'tired', 'panic', 'worried', 'overwhelmed', "can't", 'cant', 'hate',
  'scared', 'doubt', 'lonely', 'exhausted', 'pressure', 'breakdown', 'depressed',
];

export const POSITIVE_WORDS: readonly string[] = [
  'confident', 'calm', 'better', 'happy', 'hopeful', 'motivated', 'good',
  'improved', 'proud', 'relaxed', 'ready', 'progress', 'grateful', 'focused',
];

export const COPING_STRATEGIES: Record<StressCategory, readonly string[]> = {
  'academic-pressure': [
    'Break the syllabus into 25-minute focus blocks and tick off one micro-topic at a time.',
    'List what is in your control (today’s revision) vs not (the final rank) and act only on the first list.',
    'Replace “I must top this” with “I will do my honest best on the next hour”.',
  ],
  'exam-anxiety': [
    'Try box breathing before study: inhale 4s, hold 4s, exhale 4s, hold 4s — repeat 4 times.',
    'Do one full timed mock in exam-like conditions to convert unknown fear into familiar routine.',
    'Write your worry on paper, then write one realistic counter-thought beside it.',
  ],
  'self-doubt': [
    'Recall three past problems you once found impossible and now solve easily — proof you grow.',
    'Talk to yourself as you would to a struggling friend, not as a harsh critic.',
    'Set a “good-enough” bar for today instead of perfection, and meet it.',
  ],
  burnout: [
    'Schedule a real 30-minute break with movement, water, and no screens.',
    'Pick the single most important task today and let the rest wait guilt-free.',
    'Protect 7–8 hours of sleep tonight — rest is part of the preparation, not a reward.',
  ],
  'sleep-deprivation': [
    'Set a fixed wind-down alarm and stop studying 45 minutes before bed.',
    'Keep the phone outside the bed; try slow 4-7-8 breathing to fall asleep.',
    'Avoid caffeine after late afternoon and dim the lights an hour before sleep.',
  ],
  'social-isolation': [
    'Message one person you trust today, even with a short “studying is hard right now”.',
    'Join a short study group or call — shared effort lightens the load.',
    'Schedule one small social moment (a walk, a chai) as a fixed part of your day.',
  ],
  other: [
    'Name the feeling out loud — labelling an emotion measurably reduces its intensity.',
    'Take three slow breaths and write one small next step you can do in 10 minutes.',
    'Step outside for two minutes of fresh air before returning to study.',
  ],
};

export const MINDFULNESS: Record<StressCategory, string> = {
  'academic-pressure':
    '5-4-3-2-1 grounding: name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.',
  'exam-anxiety':
    'Box breathing for 2 minutes: inhale 4s, hold 4s, exhale 4s, hold 4s.',
  'self-doubt':
    'Place a hand on your heart and repeat slowly: “I am learning, and that is enough for today.”',
  burnout:
    'Progressive muscle release: tense your shoulders for 5s, release, and feel the tension drain.',
  'sleep-deprivation':
    '4-7-8 breathing: inhale 4s, hold 7s, exhale 8s — repeat four cycles to settle the body.',
  'social-isolation':
    'Loving-kindness pause: silently wish “may I be at ease” three times, then extend it to a friend.',
  other: 'One mindful minute: close your eyes and follow the full path of a single slow breath.',
};
