import { readFileSync } from 'fs';
import { join } from 'path';
import { issfRuleDocuments } from '@/data/issf-rules';
import { EQUIPMENT, MATCHES } from '@/data/rulesQuickAnswers';
import { RULES_INDEX_META } from '@/data/rulesIndexMeta';
import { groupLibrary } from '@/lib/rulesLibrary';
import type { RulesIndexPayload } from '@/lib/rulesSearch';

const { entries }: RulesIndexPayload = JSON.parse(
  readFileSync(join(process.cwd(), 'public/data/rules-search-index.json'), 'utf8')
);
const plain = (text: string) => text.toLowerCase().replace(/\s+/g, '');

const MATCH_TIMES = {
  rule: '7.7.4',
  page: 342,
  proof: ['50m Rifle Prone Men or Women 60 4 1 hour 50 minutes', 'Outdoor:1 hour, 45 minutes'],
};
const SIGHTING = {
  rule: '6.11.1.1',
  page: 244,
  proof: ['allowed 15 minutes Preparation and Sighting Time', 'fire unlimited sighting shots'],
};

it.each([MATCH_TIMES, SIGHTING, ...MATCHES.map(({ source }) => source), ...EQUIPMENT])(
  'rule $rule on page $page says what the quick answer says',
  ({ page, proof }) => {
    const text = plain(
      entries
        .filter((e) => e.page === page && e.pdfUrl.startsWith(RULES_INDEX_META.currentRulebook.localPath))
        .map((e) => e.text)
        .join(' ')
    );
    proof.forEach((words) => expect(text).toContain(plain(words)));
  }
);

it('lists every document once, apart from the current rule book shown on its own', () => {
  const titles = groupLibrary(issfRuleDocuments).flatMap(({ docs }) => docs.map((d) => d.title));
  expect(new Set(titles).size).toBe(titles.length);
  expect(titles.length + 1).toBe(new Set(issfRuleDocuments.map((d) => d.title)).size);
});
