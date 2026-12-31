import type { RuleSource } from '@/data/rulesQuickAnswers';

/**
 * What changed for 50 m rifle shooters, newest first. Found by comparing each print of the
 * rule book with the one before. rulesQuickAnswers.test.ts checks "proof" against the book.
 */
export interface RuleChange extends RuleSource {
  title: string;
  now: string;
  before: string;
}

export const RULE_CHANGES: { since: string; changes: RuleChange[] }[] = [
  {
    since: '19 October 2026',
    changes: [
      {
        title: 'An unexpected zero in a 3-position final',
        now: 'This is for the 22 minutes of kneeling and prone. The athlete fires one additional shot on the same target. If that shot registers, it counts in place of the missing one, without extra time. If it does not, the athlete moves to a reserve target and gets the time that was left plus two minutes.',
        before: 'There were no separate steps for this part of the final.',
        rule: '6.17.1.8',
        page: 266,
        proof: ['50m Three-Position Event', 'fire one (1) additional shot on the same target'],
      },
      {
        title: 'Walking to the line in a final',
        now: 'Two Jury members watch at least three steps of each athlete. If both find the walk too stiff, the Jury shows a green card after the introductions and takes off two points.',
        before: 'The penalty was there already, but not how the Jury decides.',
        rule: '7.5.2.3',
        page: 332,
        proof: ['at least three consecutive steps', 'show a green card', 'two-point penalty'],
      },
    ],
  },
  {
    since: '1 July 2026',
    changes: [
      {
        title: 'Phones',
        now: 'Mobile phones and other electronic communication devices are not permitted on the field of play.',
        before: 'They were permitted if they were not in communication mode.',
        rule: '6.7.4.4',
        page: 233,
        proof: ['Mobile phones and other electronic communication devices are not permitted on the field of play'],
      },
      {
        title: 'Shooting trousers in 3-position',
        now: 'Shooting trousers may be worn in every position, and in prone events.',
        before: 'For 3-position, this rule named only the prone stage.',
        rule: '7.5.5.4',
        page: 337,
        proof: ['Shooting Trousers may be worn in the Rifle Prone events, and any stage of Rifle 3 Position events'],
      },
      {
        title: 'A stiff walk costs points in a final',
        now: 'Athletes must walk normally, heel to toe. In a final, a stiff walk costs two points at once.',
        before: 'In finals too, there were warnings and possible penalties.',
        rule: '7.5.2.3',
        page: 332,
        proof: ['heel-toe, and not robotically stiff-legged', 'In Finals an immediate 2 point/hit penalty will be given'],
      },
      {
        title: 'Shoes need a seal at ISSF Championships',
        now: 'Shooting shoes need an ISSF seal with a serial number, like the jacket and trousers.',
        before: 'Only the jacket and trousers needed one.',
        rule: '7.5.1.2',
        page: 330,
        proof: ['shooting jackets, shooting trousers and shoes must have a seal'],
      },
      {
        title: 'Clothing checks after qualification',
        now: 'All likely finalists are checked, usually the top ten.',
        before: 'The rule did not say who had to be checked.',
        rule: '7.5.1.5',
        page: 331,
        proof: ['all likely Finalists must be included', 'Usually the top ten athletes'],
      },
    ],
  },
];
