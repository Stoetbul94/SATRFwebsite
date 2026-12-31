import { buildHomeTasks, findNextEvent, type HomeEvent, type HomeInput } from '@/lib/adminHome';

const now = new Date('2026-06-10T10:00:00Z');
const event = (id: string, date: string, more: Partial<HomeEvent> = {}): HomeEvent => ({
  id,
  title: `Match ${id}`,
  date: `${date}T00:00:00.000Z`,
  location: '',
  status: 'open',
  registrationDeadline: null,
  entries: 0,
  ...more,
});
const tasks = (input: Partial<HomeInput>) =>
  buildHomeTasks({
    now,
    pendingSince: [],
    newMessages: [],
    events: [],
    eventIdsWithScores: new Set(),
    provisionalScores: 0,
    ...input,
  }).map((t) => `${t.title} (${t.detail})`);

it('has nothing to do when nothing is waiting', () => {
  expect(tasks({})).toEqual([]);
});

it('tells how long people have waited', () => {
  expect(tasks({ pendingSince: ['2026-06-09T08:00:00Z', '2026-06-07T08:00:00Z'] })).toEqual([
    '2 people are waiting to become members (The first signed up 3 days ago)',
  ]);
  expect(tasks({ pendingSince: ['2026-06-09T08:00:00Z'] })).toEqual([
    '1 person is waiting to become a member (Signed up yesterday)',
  ]);
});

it('warns a week before entries close, and not after', () => {
  const closing = (registrationDeadline: string) =>
    tasks({ events: [event('A', '2026-07-01', { registrationDeadline, entries: 14 })] });
  expect(closing('2026-06-12T21:59:00Z')).toEqual(['Entries for Match A close in 2 days (14 entries so far)']);
  expect(closing('2026-06-10T21:59:00Z')[0]).toContain('close today');
  expect(closing('2026-06-25T21:59:00Z')).toEqual([]);
  expect(closing('2026-06-10T09:00:00Z')).toEqual([]);
});

it('asks for scores only after the day of the event', () => {
  const events = [event('A', '2026-06-05'), event('B', '2026-06-10'), event('C', '2026-06-01')];
  expect(tasks({ events, eventIdsWithScores: new Set(['C']) })).toEqual([
    'Match A has no scores yet (The event was 5 days ago)',
  ]);
});

it('finds the first event from today on', () => {
  const events = [event('C', '2026-08-01'), event('B', '2026-06-10'), event('A', '2026-06-01')];
  expect(findNextEvent(events, now)?.id).toBe('B');
  expect(findNextEvent([event('A', '2026-06-01')], now)).toBeNull();
});
