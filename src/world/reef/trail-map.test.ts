import { describe, expect, it } from 'vitest';
import { byId, trailNodes } from './trail-map';

describe.each([0, 1, 2, 3, 4])('the bottle maze at grade %i', (grade) => {
  const nodes = trailNodes(grade);

  it('has the parent of every stream', () => {
    for (const n of nodes) if (n.parent) expect(byId(nodes, n.parent), n.id).toBeDefined();
  });

  it('leads somewhere along every stream', () => {
    for (const n of nodes) if (!n.end) expect(nodes.some((k) => k.parent === n.id), n.id).toBe(true);
  });

  it('goes from the sea to the bin', () => {
    let n = byId(nodes, 'bin');
    while (n.parent) n = byId(nodes, n.parent);
    expect(n.id).toBe('sea');
  });
});

it('has more forks for older children', () => {
  expect(trailNodes(0).map((n) => n.id)).not.toContain('b2a');
  expect(trailNodes(2).map((n) => n.id)).toContain('b2a');
});
