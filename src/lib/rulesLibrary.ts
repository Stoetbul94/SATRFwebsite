import type { IssfRuleDocument } from '@/data/issf-rules';

export interface LibraryGroup {
  name: string;
  docs: IssfRuleDocument[];
}

/** First match wins, so the order of this list matters. */
const GROUPS: { name: string; has: (doc: IssfRuleDocument, title: string) => boolean }[] = [
  { name: 'Pistol, shotgun and running target', has: (_, t) => /pistol|shotgun|clay|running target|25m/i.test(t) },
  { name: 'Rifle', has: (d, t) => d.category === 'rifle' || /paper target scoring/i.test(t) },
  { name: 'Protests, appeals and range forms', has: (_, t) => /protest form|appeal form|incident report|score notification|dress advertising/i.test(t) },
  { name: 'Rule book updates and older rule books', has: (d) => d.category === 'rulebook' },
  { name: 'Conduct, safeguarding and eligibility', has: (d, t) => ['integrity', 'safeguarding', 'disciplinary', 'eligibility', 'ain', 'doping'].includes(d.category) || /integrity|harassment|safeguarding|transgender/i.test(t) },
  { name: 'Officials, judges and competition staff', has: (_, t) => /judge|referee|jury|officers|commands|ceremony|delegate|approved EST/i.test(t) },
  { name: 'Other ISSF forms and documents', has: () => true },
];
const ORDER = [1, 2, 3, 4, 5, 0, 6];

export function libraryTitle(title: string) {
  return title
    .replace(/\.(pdf|docx|xlsx|zip)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The documents in plain groups. ISSF lists some documents twice, those are shown once. */
export function groupLibrary(docs: IssfRuleDocument[]): LibraryGroup[] {
  const seen = new Set<string>();
  const groups = GROUPS.map(({ name }) => ({ name, docs: [] as IssfRuleDocument[] }));
  for (const doc of docs) {
    const title = libraryTitle(doc.title);
    if (doc.status === 'current' || seen.has(title)) continue;
    seen.add(title);
    groups[GROUPS.findIndex(({ has }) => has(doc, title))].docs.push(doc);
  }
  return ORDER.map((i) => groups[i]).filter((group) => group.docs.length > 0);
}
