import { beforeEach, describe, expect, it, vi } from 'vitest';

// loadSave reads the browser's storage under the active player; a small stand-in for both.
const store = new Map<string, string>();
const storage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
vi.stubGlobal('localStorage', storage);
vi.stubGlobal('sessionStorage', storage);
// The active player is read once, when state/profiles.ts loads.
store.set('klimaatkanjers.player', 'p1');

const { freshSave, loadSave } = await import('./engine');
const KEY = 'klimaatkanjers.world.v5#p1';

beforeEach(() => {
  store.clear();
  store.set('klimaatkanjers.player', 'p1');
});

describe('loadSave', () => {
  it('starts fresh without a save, or with a broken one', () => {
    expect(loadSave()).toEqual(freshSave());
    store.set(KEY, '{not json');
    expect(loadSave()).toEqual(freshSave());
  });

  it('keeps a save of this row as it is', () => {
    store.set(KEY, JSON.stringify({ ...freshSave(), at: 4, points: 12 }));
    const s = loadSave();
    expect(s.at).toBe(4);
    expect(s.points).toBe(12);
  });

  it('moves islands from place 4 on one along in a save from before Waterland', () => {
    const old = { ...freshSave(), at: 4, row: 1, gifts: [{ art: 'tulp', x: 1, y: 2, isle: 4 }, { art: 'roos', x: 3, y: 4, isle: 2 }], deeds: ['4:shake', '2:shake'] };
    store.set(KEY, JSON.stringify(old));
    const s = loadSave();
    expect(s.at).toBe(5);
    expect(s.gifts.map((g) => g.isle)).toEqual([5, 2]);
    expect(s.deeds).toEqual(['5:shake', '2:shake']);
    expect(s.row).toBe(2);
  });
});
