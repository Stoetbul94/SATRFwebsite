import {
  hasRepeatedPlace,
  hasSeparateLadiesFinal,
  isFinalStage,
  isLadies,
  rankOneFinal,
  type FinalScore,
  type FinalStage,
} from '@/lib/recomputeFinalRanks';
import type { Score } from '@/types/scores';

/**
 * Places in a final, worked out over everyone who shot it and not only over the
 * scores in one save.
 */

/** A whole final saved in one go for a group that was not there yet is a final of its own. */
function addsSeparateFinal(existing: FinalScore[], added: FinalScore[]): boolean {
  if (existing.length === 0 || added.length < 2) return false;
  const ladiesOnly = (list: FinalScore[]) => list.every(isLadies);
  const noLadies = (list: FinalScore[]) => !list.some(isLadies);
  return (ladiesOnly(added) && noLadies(existing)) || (noLadies(added) && ladiesOnly(existing));
}

/** Places typed by hand: each used once, but not in the order of the totals. */
function hasHandTypedPlaces(stage: FinalStage, scores: FinalScore[]): boolean {
  const placed = scores.filter((s) => s.finalRank != null);
  if (placed.length < 2 || hasRepeatedPlace(placed)) return false;
  const order = rankOneFinal(stage, placed);
  const sorted = [...placed].sort((a, b) => a.finalRank! - b.finalRank!);
  return sorted.some((s, i) => order.get(s.id) !== i + 1);
}

export interface FinalPlacesResult {
  /** Only the scores whose place changes. */
  changes: Map<string, number>;
  /** True when hand-typed places were left alone and someone should look at them. */
  needsCheck: boolean;
}

export function workOutFinalPlaces(existing: FinalScore[], added: FinalScore[]): FinalPlacesResult {
  const all = [...existing, ...added];
  const stage = all[0]?.stage;
  const result: FinalPlacesResult = { changes: new Map(), needsCheck: false };
  if (!isFinalStage(stage)) return result;

  const separate = hasSeparateLadiesFinal(existing) || addsSeparateFinal(existing, added);
  const finals = separate ? [all.filter(isLadies), all.filter((s) => !isLadies(s))] : [all];
  const addedIds = new Set(added.map((s) => s.id));

  for (const final of finals) {
    const before = final.filter((s) => !addedIds.has(s.id));
    const now = final.filter((s) => addedIds.has(s.id));
    if (hasHandTypedPlaces(stage, before) || now.some((s) => s.finalRank != null)) {
      // Never overwrite what someone typed. New scores without a place go after the last one.
      let last = Math.max(0, ...final.map((s) => s.finalRank ?? 0));
      const missing = final.filter((s) => s.finalRank == null);
      const order = rankOneFinal(stage, missing);
      missing
        .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
        .forEach((s) => result.changes.set(s.id, ++last));
      if (missing.length > 0 || hasRepeatedPlace(final)) result.needsCheck = true;
      continue;
    }
    rankOneFinal(stage, final).forEach((place, id) => {
      if (final.find((s) => s.id === id)?.finalRank !== place) result.changes.set(id, place);
    });
  }
  return result;
}

/** Scores of the same final: same event (or same name and date without one), discipline and stage. */
export async function loadFinal(
  db: FirebaseFirestore.Firestore,
  score: Pick<Score, 'eventId' | 'eventName' | 'date' | 'discipline' | 'stage'>
): Promise<FinalScore[]> {
  let query: FirebaseFirestore.Query = db.collection('scores');
  query = score.eventId
    ? query.where('eventId', '==', score.eventId)
    : query.where('eventName', '==', score.eventName).where('date', '==', score.date);
  const snapshot = await query
    .where('discipline', '==', score.discipline)
    .where('stage', '==', score.stage)
    .where('status', '==', 'official')
    .get();
  return snapshot.docs
    .map((d) => ({ ...(d.data() as Score & { deleted?: boolean }), id: d.id }))
    .filter((s) => !s.deleted);
}

/** Save the right places after scores were added to or removed from finals. */
export async function updateFinalPlaces(
  db: FirebaseFirestore.Firestore,
  touched: { id?: string; score: Omit<Score, 'id'> }[]
): Promise<{ needsCheck: boolean }> {
  const finals = new Map<string, Omit<Score, 'id'>>();
  for (const { score } of touched) {
    if (!isFinalStage(score.stage)) continue;
    const event = score.eventId || `${score.eventName}|${score.date}`;
    finals.set(`${event}|${score.discipline}|${score.stage}`, score);
  }

  const addedIds = new Set(touched.map((t) => t.id).filter(Boolean));
  let needsCheck = false;
  for (const score of Array.from(finals.values())) {
    const all = await loadFinal(db, score);
    const result = workOutFinalPlaces(
      all.filter((s) => !addedIds.has(s.id)),
      all.filter((s) => addedIds.has(s.id))
    );
    needsCheck = needsCheck || result.needsCheck;
    if (result.changes.size === 0) continue;
    const batch = db.batch();
    const updatedAt = new Date().toISOString();
    result.changes.forEach((finalRank, id) => {
      batch.update(db.collection('scores').doc(id), { finalRank, updatedAt });
    });
    await batch.commit();
  }
  return { needsCheck };
}
