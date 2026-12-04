// The little sums that come before a pick-up now and then: plain rules, no engine (Engine.sumGate opens one).

/** A sum: `a` op `b`, shown as pictures of `art`, with three answers to pick from. */
export type SumSpec = { a: { art: string; n: number }; b: { art: string; n: number }; op: '+' | '-' | '×'; answer: number; choices: number[] };

/** How hard the sums are (1-5), from the child's grade (0 for age 6) and how many sums they have solved. */
export function sumLevel(grade: number, solved: number): number {
  return Math.min([3, 3, 4, 5, 5][grade] ?? 3, ([1, 2, 3, 4, 4][grade] ?? 2) + (solved < 4 ? 0 : solved < 12 ? 1 : 2));
}

/**
 * A sum about `art` (what is picked up) and one more thing from the island (`things`). It grows with the child:
 * first plus up to 10, then up to 15 and minus within 10, then plus and minus up to 20, and for the older ones
 * groups of the same (times tables). Where it starts and how far it goes depends on age: six starts at the
 * beginning and stops at 20, eight starts at 20, nine and ten start with groups. `random` is Math.random (a test
 * gives its own).
 */
export function makeSum(art: string, things: string[], grade: number, solved: number, random: () => number = Math.random): SumSpec {
  const level = sumLevel(grade, solved);
  const r = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const shuffle = <T>(list: T[]) => list.map((x) => [random(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
  if (level >= 4 && random() < (level === 4 ? 0.4 : 0.6)) {
    // Groups of the same: at most thirty pictures, so they can still be counted.
    const groups = level === 4 ? r(2, 4) : r(3, 6);
    const each = level === 4 ? r(2, 5) : r(3, 5);
    const product = groups * each;
    const off = shuffle([...new Set([product - each, product + each, product - 1, product + 1, product + 2])].filter((n) => n > 0)).slice(0, 2);
    return { a: { art, n: groups }, b: { art, n: each }, op: '×', answer: product, choices: [product, ...off].sort((x, y) => x - y) };
  }
  const others = things.filter((x) => x !== art);
  const other = others.length ? others[Math.floor(random() * others.length)] : art;
  const minus = level > 1 && random() < 0.4;
  let a: number;
  let b: number;
  if (!minus) {
    a = level === 1 ? r(1, 5) : level === 2 ? r(2, 9) : r(3, 12);
    const max = level === 1 ? 10 : level === 2 ? 15 : 20;
    b = level === 1 ? r(1, Math.min(5, max - a)) : r(1, max - a);
  } else {
    a = level === 2 ? r(4, 10) : r(8, 20);
    b = r(1, a - (level === 2 ? 1 : 2));
  }
  const answer = minus ? a - b : a + b;
  const wrong = shuffle([answer - 2, answer - 1, answer + 1, answer + 2].filter((n) => n >= 0)).slice(0, 2);
  const choices = [answer, ...wrong].sort((x, y) => x - y);
  return { a: { art, n: a }, b: { art: minus ? art : other, n: b }, op: minus ? '-' : '+', answer, choices };
}
