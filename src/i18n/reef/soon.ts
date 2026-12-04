import type { JobText } from '../../world/isles/types';

// A job card for a job still being built, in Dutch and English.

/** Een klus die nog gebouwd wordt: zijn kaart staat er al, zodat je ziet wat er komt. */
export const soonNl = (title: string, intro: string[]): JobText => ({ title, intro, done: ['Klaar!'], steps: ['Deze klus komt binnenkort'], labels: ['Kijk'] });

/** A job still being built: its card is there already, so you can see what is coming. */
export const soonEn = (title: string, intro: string[]): JobText => ({ title, intro, done: ['Done!'], steps: ['This job is coming soon'], labels: ['Look'] });

