import {
  eventKey,
  isFinalStageForDiscipline,
  isQualificationStage,
} from '@/lib/athleteAnalytics';
import {
  formatScorePair,
  formatScoreTotalDisplay,
  qualScoreVariant,
  ringTotalForScore,
  round1,
} from '@/lib/rankingsDisplay';
import type { Discipline, Score } from '@/types/scores';

export type ScoreUnit = 'rings' | 'points';

export interface MatchRow {
  score: Score;
  /** The number the discipline is ranked on. */
  value: number;
  unit: ScoreUnit;
  /** Main score as shown to the athlete, e.g. "612.5" or "558". */
  display: string;
  /** The other way of counting the same match, when recorded. */
  secondary: string | null;
  /** Difference from the previous match counted the same way. */
  change: number | null;
  isFirst: boolean;
  isPersonalBest: boolean;
  /** Final shot at the same event, when there was one. */
  final: Score | null;
}

function toRow(score: Score): MatchRow {
  const rings = ringTotalForScore(score);
  const variant = qualScoreVariant(score.discipline, score.stage);
  const usesRings = variant === 'ringPrimary' && rings != null && rings > 0;
  const pair = formatScorePair(score.decimalTotal, rings, variant);
  return {
    score,
    value: usesRings ? rings : score.decimalTotal,
    unit: usesRings ? 'rings' : 'points',
    display: pair.primary,
    secondary: pair.secondary,
    change: null,
    isFirst: false,
    isPersonalBest: false,
    final: null,
  };
}

/** One row per qualification match in a discipline, newest first. */
export function buildMatchHistory(scores: Score[], discipline: Discipline): MatchRow[] {
  const inDiscipline = scores.filter((s) => s.discipline === discipline);
  const finals = new Map(
    inDiscipline
      .filter((s) => isFinalStageForDiscipline(s.stage, discipline))
      .map((s) => [eventKey(s), s])
  );

  const rows = inDiscipline
    .filter((s) => isQualificationStage(s.stage))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .map(toRow);

  const previous: Partial<Record<ScoreUnit, number>> = {};
  const best: Partial<Record<ScoreUnit, MatchRow>> = {};
  for (const row of rows) {
    const last = previous[row.unit];
    if (last !== undefined) row.change = round1(row.value - last);
    previous[row.unit] = row.value;

    const currentBest = best[row.unit];
    if (!currentBest || row.value > currentBest.value) best[row.unit] = row;

    row.final = finals.get(eventKey(row.score)) ?? null;
  }

  if (rows[0]) rows[0].isFirst = true;
  const newest = rows[rows.length - 1];
  const bestRow = newest && best[newest.unit];
  if (bestRow) bestRow.isPersonalBest = true;

  return rows.reverse();
}

/** Average of the latest matches counted the same way as the newest one. */
export function recentAverage(rows: MatchRow[], count = 3): { value: number; matches: number } | null {
  if (rows.length === 0) return null;
  const recent = rows.filter((r) => r.unit === rows[0].unit).slice(0, count);
  return {
    value: round1(recent.reduce((sum, r) => sum + r.value, 0) / recent.length),
    matches: recent.length,
  };
}

/** Finals at events where no qualification score was recorded. */
export function finalsWithoutQualification(scores: Score[], discipline: Discipline): Score[] {
  const qualified = new Set(
    scores
      .filter((s) => s.discipline === discipline && isQualificationStage(s.stage))
      .map(eventKey)
  );
  return scores
    .filter(
      (s) =>
        s.discipline === discipline &&
        isFinalStageForDiscipline(s.stage, discipline) &&
        !qualified.has(eventKey(s))
    )
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

/** "Up 5.3 on your previous match", in plain words. */
export function describeLatest(row: MatchRow): string {
  if (row.change === null) {
    return row.isFirst ? 'This is your first recorded match.' : '';
  }
  const amount = `${Math.abs(row.change)} ${row.unit}`;
  const trend =
    row.change > 0
      ? `Up ${amount} on your previous match.`
      : row.change < 0
        ? `Down ${amount} on your previous match.`
        : 'The same as your previous match.';
  return row.isPersonalBest ? `${trend} It is your personal best.` : trend;
}

export function describeFinal(final: Score): string {
  const score = formatScoreTotalDisplay(final);
  return final.finalRank != null ? `Final: ${score}, place ${final.finalRank}` : `Final: ${score}`;
}
