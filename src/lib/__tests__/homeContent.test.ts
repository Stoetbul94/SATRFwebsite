import { buildHomeContent } from '@/lib/homeContent';
import type { SerializedEvent } from '@/lib/firestoreEvents';
import type { Score } from '@/types/scores';

const event = (id: string, date: string, extra: Partial<SerializedEvent> = {}) =>
  ({
    id,
    title: id,
    description: '',
    date: `${date}T00:00:00.000Z`,
    location: 'Range',
    type: 'Prone',
    disciplines: ['prone_50m'],
    status: 'open',
    maxParticipants: 0,
    currentParticipants: 0,
    price: 300,
    isTestEvent: false,
    ...extra,
  }) as SerializedEvent;

const score = (shooterName: string, eventId: string, decimalTotal: number, extra: object = {}) =>
  ({
    id: `${shooterName}-${eventId}`,
    userId: null,
    shooterName,
    club: 'Club',
    category: 'open',
    eventId,
    discipline: 'prone_50m',
    stage: 'qualification',
    status: 'official',
    positions: [],
    decimalTotal,
    integerTotal: 0,
    ...extra,
  }) as unknown as Score;

const build = (events: SerializedEvent[], scores: Score[] = []) =>
  buildHomeContent({ events, scores, insights: [] });

describe('homepage content', () => {
  beforeAll(() => jest.useFakeTimers().setSystemTime(new Date('2026-12-31T08:00:00Z')));
  afterAll(() => jest.useRealTimers());

  it('never lists a finished, cancelled or test event as upcoming, even if it is still open', () => {
    const { upcoming } = build([
      event('later', '2027-03-06'),
      event('finished', '2026-10-10'),
      event('cancelled', '2027-01-10', { status: 'cancelled' }),
      event('test', '2027-01-11', { isTestEvent: true }),
      event('next', '2027-02-06'),
    ]);
    expect(upcoming.map((e) => e.id)).toEqual(['next', 'later']);
    expect(upcoming[0]).toMatchObject({
      day: '6',
      dateLabel: '6 February 2027',
      fee: 'R300',
      canEnter: true,
    });
  });

  it('still lists a match on the day it is held', () => {
    expect(build([event('today', '2026-12-31')]).upcoming).toHaveLength(1);
  });

  it('does not offer entry once entries have closed', () => {
    const [next] = build([
      event('closed', '2027-02-06', { registrationDeadline: '2026-12-01T00:00:00.000Z' }),
    ]).upcoming;
    expect(next.canEnter).toBe(false);
  });

  it('shows the latest event that has official qualification scores', () => {
    const { latestResults } = build(
      [event('old', '2026-04-25'), event('scored', '2026-09-05'), event('unscored', '2026-10-10')],
      [
        score('Low', 'scored', 590),
        score('High', 'scored', 610.4),
        score('Draft', 'unscored', 620, { status: 'provisional' }),
        score('Deleted', 'scored', 630, { deleted: true }),
        score('Finalist', 'scored', 640, { stage: 'prone_final' }),
        score('Old', 'old', 600),
      ]
    );
    expect(latestResults?.event.id).toBe('scored');
    expect(latestResults?.tables).toHaveLength(1);
    expect(latestResults?.tables[0].rows.map((r) => [r.rank, r.name, r.score])).toEqual([
      [1, 'High', '610.4'],
      [2, 'Low', '590.0'],
    ]);
  });

  it('ranks shooters by their average and shows the top three', () => {
    const { rankings } = build(
      [event('a', '2026-04-25'), event('b', '2026-09-05')],
      [
        score('One', 'a', 600),
        score('One', 'b', 610),
        score('Two', 'a', 607),
        score('Three', 'a', 590),
        score('Four', 'a', 580),
      ]
    );
    expect(rankings[0].rows.map((r) => [r.name, r.score])).toEqual([
      ['Two', '607.0'],
      ['One', '605.0'],
      ['Three', '590.0'],
    ]);
  });

  it('copes with an empty database', () => {
    expect(build([])).toMatchObject({ upcoming: [], latestResults: null, rankings: [] });
  });
});
