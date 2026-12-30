import {
  buildMatchHistory,
  describeFinal,
  describeLatest,
  finalsWithoutQualification,
  recentAverage,
} from '@/lib/matchHistory';
import type { Score } from '@/types/scores';

const score = (id: string, date: string, overrides: Partial<Score> = {}): Score =>
  ({
    id,
    date,
    eventId: `event-${id}`,
    eventName: `Match ${id}`,
    discipline: 'prone_50m',
    stage: 'qualification',
    positions: [],
    decimalTotal: 600,
    integerTotal: 0,
    innerTens: 0,
    status: 'official',
    ...overrides,
  }) as Score;

describe('buildMatchHistory', () => {
  it('lists matches newest first with the change and personal best', () => {
    const rows = buildMatchHistory(
      [
        score('b', '2026-03-01', { decimalTotal: 610.2 }),
        score('c', '2026-05-01', { decimalTotal: 605.1 }),
        score('a', '2026-01-01', { decimalTotal: 600.5 }),
      ],
      'prone_50m'
    );
    expect(rows.map((r) => [r.score.id, r.change, r.isPersonalBest])).toEqual([
      ['c', -5.1, false],
      ['b', 9.7, true],
      ['a', null, false],
    ]);
    expect(describeLatest(rows[0])).toBe('Down 5.1 points on your previous match.');
    expect(recentAverage(rows)).toEqual({ value: 605.3, matches: 3 });
  });

  it('attaches a final to its match and keeps other finals separate', () => {
    const scores = [
      score('a', '2026-01-01'),
      score('f1', '2026-01-01', {
        eventId: 'event-a',
        stage: 'prone_final',
        decimalTotal: 224.6,
        finalRank: 4,
      }),
      score('f2', '2026-02-01', { stage: 'prone_final' }),
    ];
    const rows = buildMatchHistory(scores, 'prone_50m');
    expect(rows).toHaveLength(1);
    expect(describeFinal(rows[0].final!)).toBe('Final: 224.6, place 4');
    expect(finalsWithoutQualification(scores, 'prone_50m').map((s) => s.id)).toEqual(['f2']);
  });

  it('never compares a ring score with a decimal score', () => {
    const rows = buildMatchHistory(
      [
        score('a', '2026-01-01', { discipline: 'three_position_50m', decimalTotal: 580.4 }),
        score('b', '2026-02-01', {
          discipline: 'three_position_50m',
          decimalTotal: 0,
          integerTotal: 551,
        }),
      ],
      'three_position_50m'
    );
    expect(rows[0]).toMatchObject({ unit: 'rings', display: '551', change: null, isPersonalBest: true });
    expect(rows[1].isPersonalBest).toBe(false);
    expect(describeLatest(rows[0])).toBe('');
  });

  it('returns nothing for a discipline without matches', () => {
    expect(buildMatchHistory([score('a', '2026-01-01')], 'fclass_open')).toEqual([]);
    expect(recentAverage([])).toBeNull();
  });
});
