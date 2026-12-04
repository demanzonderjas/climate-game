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

const { freshSave, loadSave, writeSave, PLACES, SAVE_V } = await import('./save');
const KEY = 'klimaatkanjers.world.v5#p1';
const place = (id: string) => PLACES.indexOf(id);
const stored = () => JSON.parse(store.get(KEY)!);
const put = (raw: unknown) => store.set(KEY, JSON.stringify(raw));

beforeEach(() => {
  store.clear();
  store.set('klimaatkanjers.player', 'p1');
});

describe('loadSave', () => {
  it('starts fresh without a save, or with one that cannot be read', () => {
    expect(loadSave()).toEqual(freshSave());
    store.set(KEY, '{not json');
    expect(loadSave()).toEqual(freshSave());
    put([1, 2]);
    expect(loadSave()).toEqual(freshSave());
  });

  it('brings a save from before Waterland (version 1) to the right islands', () => {
    // Then the row was Kanjereiland, Stad, Boer, IJs, Koraalzee: place 4 was the Koraalzee.
    put({ ...freshSave(), at: 4, gifts: [{ art: 'tulp', x: 1, y: 2, isle: 4 }, { art: 'roos', x: 3, y: 4 }], deeds: ['4:shake', '2:shake', '0:place:sum'], homes: { '4:schildpad': [5, 6] } });
    const s = loadSave();
    expect(s.at).toBe(place('koraal'));
    expect(s.gifts.map((g) => g.isle)).toEqual([place('koraal'), place('kanjer')]);
    expect(s.deeds).toEqual([`${place('koraal')}:shake`, `${place('boer')}:shake`, '0:place:sum']);
    // The first migration forgot the animals' homes: they move along now too.
    expect(s.homes).toEqual({ [`${place('koraal')}:schildpad`]: [5, 6] });
  });

  it('reads a save of version 2 (places in the row with Waterland)', () => {
    put({ ...freshSave(), row: 2, at: 4, dropped: [{ carry: { kind: 'shovel' }, x: 1, y: 2, isle: 4 }], deeds: ['4:jam'] });
    const s = loadSave();
    expect(s.at).toBe(place('water'));
    expect(s.dropped?.some((d) => d.isle === place('water') && d.carry.kind === 'shovel')).toBe(true);
    expect(s.deeds).toEqual([`${place('water')}:jam`]);
    expect('row' in s).toBe(false);
  });

  it('leaves out what lies on an island that is no longer in the game', () => {
    put({ v: SAVE_V, ...freshSave(), at: 'atlantis', gifts: [{ art: 'tulp', x: 1, y: 2, isle: 'atlantis' }], deeds: ['atlantis:dive', 'stad:bus'] });
    const s = loadSave();
    expect(s.at).toBe(0);
    expect(s.gifts).toEqual([]);
    expect(s.deeds).toEqual([`${place('stad')}:bus`]);
  });

  it('uses a new game\'s value for anything missing or of the wrong kind', () => {
    put({ v: SAVE_V, at: 'kanjer', points: 'lots', picked: null, animals: {}, names: { bee: 'Bea' } });
    const s = loadSave();
    expect(s.points).toBe(freshSave().points);
    expect(s.picked).toEqual([]);
    expect(s.animals).toEqual([]);
    expect(s.names).toEqual({ bee: 'Bea' });
    expect(s.spots).toEqual(freshSave().spots);
  });
});

describe('writeSave', () => {
  it('keeps islands by id, and reads back the same save', () => {
    const s = { ...freshSave(), at: place('water'), gifts: [{ art: 'tulp', x: 1, y: 2, isle: place('ijs') }], deeds: [`${place('koraal')}:dive`], homes: { [`${place('boer')}:kip`]: [7, 8] as [number, number] } };
    writeSave(s);
    const raw = stored();
    expect(raw.v).toBe(SAVE_V);
    expect(raw.at).toBe('water');
    expect(raw.gifts[0].isle).toBe('ijs');
    expect(raw.deeds).toEqual(['koraal:dive']);
    expect(raw.homes).toEqual({ 'boer:kip': [7, 8] });
    expect(loadSave()).toEqual(s);
  });
});
