import { updateFinalPlaces } from '@/lib/finalPlaces';
import { sanitizeForFirestore } from '@/lib/firestoreSanitize';
import { buildScore } from '@/lib/issf';
import { findReplaceableScores } from '@/lib/scoreReplace';
import type { Score, ScoreInput } from '@/types/scores';

export interface SaveScoresResult {
  ids: string[];
  replaced: number;
  /** Extra sentence for the person saving, or an empty string. */
  notice: string;
}

/**
 * Save checked scores, replace older ones of the same shooter, put the finals in
 * order and record it in the Audit Log. Used by manual entry and by the import.
 */
export async function saveScores(
  db: FirebaseFirestore.Firestore,
  inputs: ScoreInput[],
  adminUid: string | null,
  action: 'create_score' | 'import_scores'
): Promise<SaveScoresResult> {
  const createdBy = adminUid || 'admin';
  const replaceIds = new Set<string>();
  for (const input of inputs) {
    (await findReplaceableScores(db, input)).forEach((id) => replaceIds.add(id));
  }

  // One batch: either the new scores replace the old ones, or nothing changes at all.
  const batch = db.batch();
  const now = new Date().toISOString();
  const created: { id: string; score: Omit<Score, 'id'> }[] = inputs.map((input) => {
    const score = buildScore(input, { createdBy });
    const ref = db.collection('scores').doc();
    batch.set(ref, sanitizeForFirestore(score));
    return { id: ref.id, score };
  });
  replaceIds.forEach((id) =>
    batch.update(db.collection('scores').doc(id), { deleted: true, deletedAt: now, deletedBy: createdBy })
  );
  await batch.commit();

  // The scores are saved from here on, so a fault below must not look like a failed save.
  let notice = '';
  try {
    const { needsCheck } = await updateFinalPlaces(db, created);
    if (needsCheck) notice = ' Please check the places in this final, because some were typed by hand.';
  } catch (error) {
    console.error('Final places could not be updated:', error);
    notice = ' The places in the final could not be updated. Please check them.';
  }

  try {
    await db.collection('adminActions').add({
      adminId: adminUid,
      action,
      targetId: created.length === 1 ? created[0].id : created[0].score.eventId || '',
      details: {
        eventName: created[0].score.eventName ?? '',
        saved: created.length,
        replaced: replaceIds.size,
        ...(created.length === 1 ? { shooterName: created[0].score.shooterName } : {}),
      },
      timestamp: now,
    });
  } catch (error) {
    console.error('Audit Log entry failed:', error);
  }

  return { ids: created.map((c) => c.id), replaced: replaceIds.size, notice };
}
