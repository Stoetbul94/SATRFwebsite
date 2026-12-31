/**
 * Short answers from the current ISSF rule book. Every answer names its rule and page, and
 * rulesQuickAnswers.test.ts checks them against the text of the book. A new book that
 * changes one of them makes that test fail.
 */
export interface RuleSource {
  rule: string;
  page: number;
  /** Words from the rule itself, used by the test. */
  proof: string[];
}

export interface EquipmentAnswer extends RuleSource {
  item: string;
  answer: string;
}

export const MATCHES: { name: string; facts: Record<string, string>; source: RuleSource }[] = [
  {
    name: '50 m prone',
    facts: {
      'Match shots': '60',
      'Time for the match': '50 minutes',
      'Preparation and sighting': '15 minutes before the match, unlimited sighting shots',
      Scoring: 'Decimals',
    },
    source: {
      rule: '6.11.9.3',
      page: 251,
      // The search text stops before the times on this page. The test reads those in table 7.7.4.
      proof: ['50m RIFLE PRONE', 'Decimal scoring for all relays'],
    },
  },
  {
    name: '50 m 3-position',
    facts: {
      'Match shots': '60: 20 kneeling, then 20 prone, then 20 standing',
      'Time for the match': '1 hour 45 minutes outdoors, 1 hour 30 minutes indoors',
      'Preparation and sighting': '15 minutes before the match, unlimited sighting shots',
      Scoring: 'Whole rings',
    },
    source: {
      rule: '6.11.9.2',
      page: 250,
      proof: ['Full ring', 'Fifteen (15) minutes', 'Kneeling, Prone, Standing', '1hr 45 minutes', '1 hr 30 minutes'],
    },
  },
];

export const EQUIPMENT: EquipmentAnswer[] = [
  {
    item: 'Rifle weight',
    answer: 'At most 8.0 kg, weighed with everything that is on it.',
    rule: '7.7.5',
    page: 343,
    proof: ['50m Rifle 3 Positions and Prone 8.0kg', 'weighed with all accessories'],
  },
  {
    item: 'Ammunition',
    answer: '5.6 mm (.22) Long Rifle.',
    rule: '7.7.5',
    page: 343,
    proof: ['5.6mm (.22”) Long Rifle'],
  },
  {
    item: 'Palm rest',
    answer: 'Only in the standing position.',
    rule: '7.7.5',
    page: 343,
    proof: ['palm rest only standing'],
  },
  {
    item: 'Jacket and trousers',
    answer: 'At most 2.5 mm thick, or 5 mm measured double. Reinforcements at most 10 mm.',
    rule: '7.5.2.1',
    page: 331,
    proof: ['Normal Single 2.5mm 2.5mm', 'Normal Double 5.0mm 5.0mm', 'Reinforcements Single 10.0mm 10.0mm'],
  },
  {
    item: 'Clothes underneath',
    answer: 'At most 2.5 mm thick. No jeans or ordinary trousers under shooting trousers.',
    rule: '7.5.7.1',
    page: 338,
    proof: ['must not be thicker than 2.5mm single', 'Jeans or other ordinary trousers cannot be worn'],
  },
  {
    item: 'Glove',
    answer: 'At most 16 mm, front and back together, and no more than 50 mm past the wrist.',
    rule: '7.5.6',
    page: 338,
    proof: ['must not exceed 16mm', 'must not extend more than 50mm beyond the wrist'],
  },
  {
    item: 'Sling',
    answer: 'At most 40 mm wide.',
    rule: '7.5.8.2',
    page: 338,
    proof: ['Maximum sling width is 40mm'],
  },
  {
    item: 'Scoring protest',
    answer: 'Within 10 minutes after the preliminary results are posted.',
    rule: '6.16.5.1',
    page: 264,
    proof: ['within 10 minutes after Preliminary Results are posted'],
  },
];
