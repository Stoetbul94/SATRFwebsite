/** What the admin start page shows. Everything here is worked out from data already loaded. */

export interface HomeTask {
  id: string;
  title: string;
  detail: string;
  button: string;
  href: string;
  /** Someone is waiting for an answer. */
  urgent: boolean;
}

export interface HomeEvent {
  id: string;
  title: string;
  /** ISO time. Event dates are saved as midnight UTC of the day itself. */
  date: string;
  location: string;
  status: string;
  registrationDeadline: string | null;
  entries: number;
}

export interface HomeInput {
  now: Date;
  pendingSince: string[];
  newMessages: { subject: string; createdAt: string }[];
  events: HomeEvent[];
  eventIdsWithScores: Set<string>;
  provisionalScores: number;
}

export interface AdminHomeData {
  tasks: HomeTask[];
  nextEvent: HomeEvent | null;
  totals: { members: number; events: number; scores: number };
  recent: { id: string; text: string; about: string; admin: string; timestamp: string }[];
}

const DAY = 24 * 60 * 60 * 1000;
const CLOSING_SOON_DAYS = 7;

/** The calendar day in South Africa, such as "2027-03-12". */
export function southAfricanDay(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
}

function daysBetween(fromDay: string, toDay: string): number {
  return Math.round((Date.parse(toDay) - Date.parse(fromDay)) / DAY);
}

function daysAgo(iso: string, today: string): string {
  const days = daysBetween(southAfricanDay(new Date(iso)), today);
  if (days <= 0) return 'today';
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export function isEventOver(eventDate: string, now: Date): boolean {
  return eventDate.slice(0, 10) < southAfricanDay(now);
}

export function findNextEvent(events: HomeEvent[], now: Date): HomeEvent | null {
  return (
    events
      .filter((e) => e.date && !isEventOver(e.date, now))
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  );
}

export function buildHomeTasks(input: HomeInput): HomeTask[] {
  const { now, pendingSince, newMessages, events, eventIdsWithScores, provisionalScores } = input;
  const today = southAfricanDay(now);
  const tasks: HomeTask[] = [];

  if (pendingSince.length > 0) {
    const oldest = pendingSince.filter(Boolean).sort()[0];
    const one = pendingSince.length === 1;
    tasks.push({
      id: 'members',
      title: one
        ? '1 person is waiting to become a member'
        : `${pendingSince.length} people are waiting to become members`,
      detail: oldest ? `${one ? 'Signed up' : 'The first signed up'} ${daysAgo(oldest, today)}` : '',
      button: 'Review',
      href: '/admin/users?status=pending',
      urgent: true,
    });
  }

  if (newMessages.length > 0) {
    const newest = [...newMessages].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    tasks.push({
      id: 'messages',
      title: newMessages.length === 1 ? '1 new message' : `${newMessages.length} new messages`,
      detail: `"${newest.subject || 'No subject'}" came in ${daysAgo(newest.createdAt, today)}`,
      button: 'Read',
      href: '/admin/messages',
      urgent: true,
    });
  }

  for (const event of events) {
    if (!event.registrationDeadline || event.status === 'closed' || isEventOver(event.date, now)) continue;
    const left = new Date(event.registrationDeadline).getTime() - now.getTime();
    if (left <= 0 || left > CLOSING_SOON_DAYS * DAY) continue;
    const days = daysBetween(today, southAfricanDay(new Date(event.registrationDeadline)));
    const when = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
    tasks.push({
      id: `closing-${event.id}`,
      title: `Entries for ${event.title} close ${when}`,
      detail: event.entries === 1 ? '1 entry so far' : `${event.entries} entries so far`,
      button: 'See entries',
      href: `/admin/events/${event.id}/registrations`,
      urgent: false,
    });
  }

  for (const event of events) {
    if (!event.date || !isEventOver(event.date, now) || eventIdsWithScores.has(event.id)) continue;
    tasks.push({
      id: `scores-${event.id}`,
      title: `${event.title} has no scores yet`,
      detail: `The event was ${daysAgo(event.date, today)}`,
      button: 'Add scores',
      href: '/admin/scores/import',
      urgent: false,
    });
  }

  if (provisionalScores > 0) {
    tasks.push({
      id: 'provisional',
      title:
        provisionalScores === 1 ? '1 score is still provisional' : `${provisionalScores} scores are still provisional`,
      detail: 'They count for the rankings only after you make them official',
      button: 'Check scores',
      href: '/admin/scores?status=provisional',
      urgent: false,
    });
  }

  return tasks;
}
