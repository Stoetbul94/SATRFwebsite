import { rank3pFinalists, rankProneFinalists } from '@/lib/issf';
import { rankingValueForScore } from '@/lib/rankingsDisplay';
import type { Discipline, Score, ScoreStage } from '@/types/scores';

export type FinalStage = 'prone_final' | '3p_final';

export interface FinalistDoc {
  id: string;
  decimalTotal: number;
  rankingTotal?: number;
  eliminatedAtShot?: number | null;
}

export function isFinalStage(stage: ScoreStage | undefined): stage is FinalStage {
  return stage === 'prone_final' || stage === '3p_final';
}

export function computeFinalRankMap(stage: FinalStage, docs: FinalistDoc[]): Map<string, number> {
  if (stage === '3p_final') {
    return rank3pFinalists(
      docs.map((d) => ({
        id: d.id,
        eliminatedAtShot: d.eliminatedAtShot,
        decimalTotal: d.decimalTotal,
      })),
    );
  }
  return rankProneFinalists(
    docs.map((d) => ({
      id: d.id,
      decimalTotal: d.rankingTotal ?? d.decimalTotal,
    })),
  );
}

export type FinalScore = Pick<
  Score,
  'category' | 'decimalTotal' | 'eliminatedAtShot' | 'finalRank' | 'discipline' | 'stage'
> &
  Partial<Score> & { id: string };

export const isLadies = (s: FinalScore) => s.category === 'ladies';

export function hasRepeatedPlace(scores: FinalScore[]): boolean {
  const places = scores.map((s) => s.finalRank).filter((r): r is number => r != null);
  return new Set(places).size !== places.length;
}

/** The ladies shot their own final when both groups have, for example, a first place. */
export function hasSeparateLadiesFinal(scores: FinalScore[]): boolean {
  const ladies = scores.filter(isLadies);
  const others = scores.filter((s) => !isLadies(s));
  if (hasRepeatedPlace(ladies) || hasRepeatedPlace(others)) return false;
  const otherPlaces = new Set(others.map((s) => s.finalRank).filter((r) => r != null));
  return ladies.some((s) => s.finalRank != null && otherPlaces.has(s.finalRank));
}

/** Places within one final. */
export function rankOneFinal(stage: FinalStage, scores: FinalScore[]): Map<string, number> {
  // Equal totals keep the order they already have, so a shoot-off result is not lost.
  const ordered = [...scores].sort((a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999));
  return computeFinalRankMap(
    stage,
    ordered.map((s) => ({
      id: s.id,
      decimalTotal: s.decimalTotal,
      rankingTotal: rankingValueForScore(s as unknown as Score),
      eliminatedAtShot: s.eliminatedAtShot,
    }))
  );
}

export interface RecomputeFinalRanksParams {
  eventId: string;
  discipline: Discipline;
  stage: FinalStage;
}

type FirestoreDb = FirebaseFirestore.Firestore;

export async function recomputeFinalRanksForEvent(
  db: FirestoreDb,
  { eventId, discipline, stage }: RecomputeFinalRanksParams,
): Promise<void> {
  if (!eventId) return;

  const snapshot = await db
    .collection('scores')
    .where('eventId', '==', eventId)
    .where('discipline', '==', discipline)
    .where('stage', '==', stage)
    .where('status', '==', 'official')
    .get();

  const docs = snapshot.docs
    .filter((d) => !(d.data() as Score & { deleted?: boolean }).deleted)
    .map((d) => ({ ...(d.data() as Score), id: d.id }));

  if (docs.length === 0) return;

  const finals = hasSeparateLadiesFinal(docs)
    ? [docs.filter(isLadies), docs.filter((s) => !isLadies(s))]
    : [docs];
  const rankMap = new Map(finals.flatMap((final) => Array.from(rankOneFinal(stage, final))));
  const batch = db.batch();
  const updatedAt = new Date().toISOString();

  for (const doc of docs) {
    const rank = rankMap.get(doc.id);
    if (rank != null) {
      batch.update(db.collection('scores').doc(doc.id), { finalRank: rank, updatedAt });
    }
  }

  await batch.commit();
}

export function finalGroupsToRecomputeAfterUpdate(
  existing: Pick<Score, 'eventId' | 'discipline' | 'stage' | 'decimalTotal'>,
  updated: Pick<Score, 'eventId' | 'discipline' | 'stage' | 'decimalTotal'>,
): RecomputeFinalRanksParams[] {
  const oldStage = existing.stage ?? 'qualification';
  const newStage = updated.stage ?? 'qualification';
  const groups: RecomputeFinalRanksParams[] = [];
  const seen = new Set<string>();

  const add = (eventId: string, discipline: Discipline, stage: FinalStage) => {
    if (!eventId) return;
    const key = `${eventId}|${discipline}|${stage}`;
    if (seen.has(key)) return;
    seen.add(key);
    groups.push({ eventId, discipline, stage });
  };

  if (isFinalStage(newStage)) {
    add(updated.eventId, updated.discipline, newStage);
  }

  const leftOldFinalGroup =
    isFinalStage(oldStage) &&
    (oldStage !== newStage ||
      existing.eventId !== updated.eventId ||
      existing.discipline !== updated.discipline);

  if (leftOldFinalGroup) {
    add(existing.eventId, existing.discipline, oldStage);
  }

  return groups;
}
