import { disciplinePublicLabel } from '@/lib/eventDisciplines';
import { deriveEventHubStatus } from '@/lib/eventHub/status';
import { isEventPast } from '@/lib/eventDisplay';
import { mergeFiringLineItems, type FiringLineItem } from '@/lib/firingLineContent';
import type { SerializedEvent } from '@/lib/firestoreEvents';
import { buildRankRows } from '@/lib/rankings';
import { buildEventResultBoard } from '@/lib/issf';
import { formatScorePair, qualScoreVariant } from '@/lib/rankingsDisplay';
import type { Discipline, Score } from '@/types/scores';

export interface HomeEvent {
  id: string;
  title: string;
  day: string;
  month: string;
  dateLabel: string;
  location: string;
  disciplines: string[];
  fee: string | null;
  canEnter: boolean;
  statusLabel: string;
}

export interface HomeTableRow {
  rank: number;
  name: string;
  club: string;
  score: string;
}

export interface HomeTable {
  discipline: Discipline;
  label: string;
  rows: HomeTableRow[];
}

export interface HomeContent {
  /** Highest ten-shot prone series in an official qualification score. */
  bestSeries: { score: number; name: string } | null;
  upcoming: HomeEvent[];
  latestResults: { event: HomeEvent; tables: HomeTable[] } | null;
  rankings: HomeTable[];
  news: FiringLineItem[];
}

type StoredScore = Score & { deleted?: boolean };

const DISCIPLINE_ORDER: Discipline[] = [
  'prone_50m',
  'three_position_50m',
  'fclass_open',
  'fclass_tr',
];

const TOP = 3;

/** Dates are turned into text here, on the server, so every visitor sees the same day. */
function dateParts(iso: string) {
  const date = new Date(iso);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', ...options }).format(date);
  return {
    day: format({ day: 'numeric' }),
    month: format({ month: 'short' }),
    dateLabel: format({ day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

const STATUS_TEXT: Record<string, string> = {
  'OPEN FOR ENTRIES': 'Entries open',
  'EVENT FULL': 'Event full',
  'ENTRIES CLOSED': 'Entries closed',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

function toHomeEvent(event: SerializedEvent & { date: string }): HomeEvent {
  const status = deriveEventHubStatus({
    status: event.status,
    eventDate: new Date(event.date),
    maxParticipants: event.maxParticipants,
    currentParticipants: event.currentParticipants,
    registrationDeadline: event.registrationDeadline ? new Date(event.registrationDeadline) : null,
  });
  return {
    id: event.id,
    title: event.title,
    ...dateParts(event.date),
    location: event.location,
    disciplines: event.disciplines.map(disciplinePublicLabel),
    fee: event.price ? `R${event.price}` : null,
    canEnter: status === 'OPEN FOR ENTRIES',
    statusLabel: STATUS_TEXT[status] ?? status,
  };
}

function toTables(
  scores: Score[],
  rowsFor: (scores: Score[], discipline: Discipline) => HomeTableRow[]
): HomeTable[] {
  return DISCIPLINE_ORDER.map((discipline) => ({
    discipline,
    label: disciplinePublicLabel(discipline),
    rows: rowsFor(
      scores.filter((s) => s.discipline === discipline),
      discipline
    ).slice(0, TOP),
  })).filter((table) => table.rows.length > 0);
}

function rankingRows(scores: Score[], discipline: Discipline): HomeTableRow[] {
  return buildRankRows(scores, discipline).map((row) => ({
    rank: row.rank,
    name: row.shooterName,
    club: row.club,
    score: formatScorePair(row.average, row.averageRings, qualScoreVariant(discipline)).primary,
  }));
}

/** Same order as the qualification table on the event page. */
function resultRows(scores: Score[], discipline: Discipline): HomeTableRow[] {
  return buildEventResultBoard(scores, discipline).qualification.map((row) => ({
    rank: row.place,
    name: row.shooterName,
    club: row.club,
    score: formatScorePair(row.decimalTotal, row.integerTotal, qualScoreVariant(discipline))
      .primary,
  }));
}

function findBestSeries(scores: Score[]): HomeContent['bestSeries'] {
  let best: HomeContent['bestSeries'] = null;
  for (const s of scores) {
    if (s.discipline !== 'prone_50m') continue;
    for (const { decimal } of (s.positions ?? []).flatMap((p) => p.series ?? [])) {
      if (decimal <= 109 && decimal > (best?.score ?? 0)) {
        best = { score: decimal, name: s.shooterName };
      }
    }
  }
  return best;
}

export function buildHomeContent(input: {
  events: SerializedEvent[];
  scores: StoredScore[];
  insights: FiringLineItem[];
}): HomeContent {
  const events = input.events
    .filter((e): e is SerializedEvent & { date: string } => Boolean(e.date) && !e.isTestEvent)
    .filter((e) => !['cancelled', 'canceled'].includes(e.status.toLowerCase()))
    .sort((a, b) => a.date.localeCompare(b.date));

  const scores = input.scores.filter(
    (s) => !s.deleted && s.status === 'official' && (!s.stage || s.stage === 'qualification')
  );

  const latest = [...events]
    .reverse()
    .find((e) => isEventPast(new Date(e.date)) && scores.some((s) => s.eventId === e.id));

  return {
    bestSeries: findBestSeries(scores),
    upcoming: events
      .filter((e) => !isEventPast(new Date(e.date)))
      .slice(0, 4)
      .map(toHomeEvent),
    latestResults: latest
      ? {
          event: toHomeEvent(latest),
          tables: toTables(
            scores.filter((s) => s.eventId === latest.id),
            resultRows
          ),
        }
      : null,
    rankings: toTables(scores, rankingRows),
    news: mergeFiringLineItems(input.insights).slice(0, 4),
  };
}
