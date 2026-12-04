import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';
import { soonEn as soon } from './soon';

// The texts of job telling (English; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: soon('The big count', ['Dive one more time and count again.', 'What has changed?']),
};

export const text: EndingText = {};
