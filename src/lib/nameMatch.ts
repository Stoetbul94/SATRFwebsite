export type NameMatch = 'same' | 'similar';

/** Lower case words without accents. Hyphens and full stops separate, apostrophes disappear. */
function words(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’`]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** How many letters must change to turn one word into the other. */
function lettersDifferent(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      row.push(Math.min(previous[j] + 1, row[j - 1] + 1, swap));
    }
    previous = row;
  }
  return previous[b.length];
}

/** One wrong letter in a short word, two in a long one. */
function nearlyEqual(a: string, b: string): boolean {
  const shortest = Math.min(a.length, b.length);
  if (shortest < 4) return a === b;
  return lettersDifferent(a, b) <= (shortest >= 8 ? 2 : 1);
}

function firstNamesFit(a: string, b: string): boolean {
  if (nearlyEqual(a, b)) return true;
  // "J Smith" for "Jane Smith", "Jo" for "Joanne".
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return long.startsWith(short);
}

/**
 * Could two typed names be the same person?
 * "similar" is only a hint for an admin to look at, never a reason to link by itself.
 */
export function compareNames(a: string, b: string): NameMatch | null {
  const first = words(a);
  const second = words(b);
  if (first.length === 0 || second.length === 0) return null;
  if (first.join('') === second.join('')) return 'same';
  if (first.length < 2 || second.length < 2) return null;

  // The same words in another order, for example "Smith Jane".
  if ([...first].sort().join(' ') === [...second].sort().join(' ')) return 'similar';

  const surname = (list: string[]) => list.slice(1).join('');
  const last = (list: string[]) => list[list.length - 1];
  const surnamesFit =
    nearlyEqual(surname(first), surname(second)) || nearlyEqual(last(first), last(second));
  return surnamesFit && firstNamesFit(first[0], second[0]) ? 'similar' : null;
}
