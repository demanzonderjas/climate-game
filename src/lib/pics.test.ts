import { describe, expect, it } from 'vitest';
import { picsIn, plainText, splitPics } from './pics';

describe('pictures in text', () => {
  it('cuts a line into words and pictures', () => {
    expect(splitPics('Haal [[helm-tray]] helmgras bij de kar.')).toEqual(['Haal ', { art: 'helm-tray' }, ' helmgras bij de kar.']);
    expect(splitPics('[[shovel]]')).toEqual([{ art: 'shovel' }]);
    expect(splitPics('Geen plaatje.')).toEqual(['Geen plaatje.']);
  });

  it('leaves placeholders alone', () => {
    expect(splitPics('Nog {n} [[g-sprout]]')).toEqual(['Nog {n} ', { art: 'g-sprout' }]);
  });

  it('gives the plain text and the art ids', () => {
    expect(plainText('Haal [[helm-tray]] helmgras.')).toBe('Haal helmgras.');
    expect(picsIn('Een [[a]] en een [[b-c]].')).toEqual(['a', 'b-c']);
  });
});
