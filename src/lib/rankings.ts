import type { Discipline, Score } from '@/types/scores';
import {
  aggregateShooterRings,
  isFClassDiscipline,
  rankingValueForScore,
  round1,
  sortRankRowsForDiscipline,
} from '@/lib/rankingsDisplay';

export interface ShooterRankRow {
  rank: number;
  userId: string | null;
  shooterName: string;
  club: string;
  category: string;
  isVeteran?: boolean;
  discipline: string;
  average: number;
  best: number;
  eventCount: number;
  averageRings?: number | null;
  bestRings?: number | null;
}

/** One ranked row per shooter, from qualification scores in a single discipline. */
export function buildRankRows(scores: Score[], discipline: Discipline): ShooterRankRow[] {
  const groups = new Map<string, Score[]>();
  for (const s of scores) {
    const key = s.userId || `${s.shooterName.toLowerCase()}|${s.club.toLowerCase()}`;
    const list = groups.get(key) ?? [];
    list.push(s);
    groups.set(key, list);
  }

  const rows = Array.from(groups.values()).map((list): ShooterRankRow => {
    const totals = list.map((s) =>
      isFClassDiscipline(discipline) ? rankingValueForScore(s) : s.decimalTotal
    );
    const { averageRings, bestRings } = aggregateShooterRings(list);
    const latest = list[0];
    return {
      rank: 0,
      userId: latest.userId,
      shooterName: latest.shooterName,
      club: latest.club,
      category: latest.category,
      isVeteran: latest.isVeteran === true,
      discipline,
      average: round1(totals.reduce((a, b) => a + b, 0) / totals.length),
      best: round1(Math.max(...totals)),
      eventCount: list.length,
      averageRings,
      bestRings,
    };
  });

  return sortRankRowsForDiscipline(rows, discipline);
}
