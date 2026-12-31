import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyScorerFromToken } from '@/lib/admin';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { validateScoreInput } from '@/lib/issf';
import type { ScoreInput, Score } from '@/types/scores';
import { enrichScoreInput, type MemberLookup } from '@/lib/scoreMemberEnrich';
import { saveScores } from '@/lib/saveScores';
import { filterScoresByLinkStatus, memberDisplayName } from '@/lib/memberLink';

/**
 * /api/admin/scores
 *  GET  — list scores (admin), optional ?status & ?search & ?discipline
 *  POST — create one or more scores from ScoreInput[] (manual entry / import)
 *
 * Writes go through the ISSF validator + buildScore() so totals are always
 * derived server-side. Unmatched shooters are linked to a member by
 * name + club when possible.
 */

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const { canScore, userId: adminUid } = await verifyScorerFromToken(token);
  if (!canScore) {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }

  const db = getAdminDb();

  // --- LIST ---
  if (req.method === 'GET') {
    try {
      let query: FirebaseFirestore.Query = db.collection('scores');
      const { status, search, discipline, link } = req.query;
      if (status && status !== 'all') query = query.where('status', '==', status);
      if (discipline && discipline !== 'all') query = query.where('discipline', '==', discipline);

      const snapshot = await query.limit(1000).get();
      let scores = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }) as Score & { deleted?: boolean })
        .filter((s) => !s.deleted);
      scores.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      const linkFilter =
        link === 'linked' || link === 'unlinked' ? link : 'all';
      scores = filterScoresByLinkStatus(scores, linkFilter);

      if (search && typeof search === 'string') {
        const q = search.toLowerCase();
        scores = scores.filter(
          (s) =>
            s.shooterName?.toLowerCase().includes(q) ||
            s.club?.toLowerCase().includes(q) ||
            s.eventName?.toLowerCase().includes(q)
        );
      }

      const userIds = Array.from(
        new Set(scores.map((s) => s.userId).filter((id): id is string => Boolean(id)))
      );
      const memberNameById = new Map<string, string>();
      if (userIds.length > 0) {
        const refs = userIds.map((uid) => db.collection('users').doc(uid));
        const userDocs = await db.getAll(...refs);
        for (const userDoc of userDocs) {
          if (!userDoc.exists) continue;
          const data = userDoc.data() as Record<string, unknown>;
          memberNameById.set(userDoc.id, memberDisplayName(data));
        }
      }

      const scoresWithMember = scores.map((s) => ({
        ...s,
        linkedMemberName: s.userId ? memberNameById.get(s.userId) ?? null : null,
      }));

      return res.status(200).json({ scores: scoresWithMember });
    } catch (error: any) {
      console.error('Error fetching scores:', error);
      return res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }

  // --- CREATE ---
  if (req.method === 'POST') {
    try {
      const body = req.body ?? {};
      const inputs: ScoreInput[] = Array.isArray(body.scores) ? body.scores : [body];
      if (inputs.length === 0) {
        return res.status(400).json({ error: 'No scores provided' });
      }
      if (inputs.length > 1000) {
        return res.status(400).json({ error: 'Maximum 1000 scores per request' });
      }

      // Validate all first; only write if every row is acceptable.
      const errors: { index: number; issues: any[] }[] = [];
      inputs.forEach((input, i) => {
        const strict = (input.status ?? 'official') === 'official';
        const result = validateScoreInput(input, { strict });
        if (!result.valid) errors.push({ index: i, issues: result.errors });
      });
      if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
      }

      const cache = new Map<string, string | null>();
      const memberCache = new Map<string, MemberLookup | null>();

      const enrichedInputs: ScoreInput[] = [];
      for (const input of inputs) {
        enrichedInputs.push(await enrichScoreInput(db, input, cache, memberCache));
      }

      const { ids, replaced, notice } = await saveScores(db, enrichedInputs, adminUid, 'create_score');
      return res.status(201).json({
        success: true,
        message:
          (replaced > 0
            ? `Saved ${ids.length} score(s) and replaced ${replaced} older one(s).`
            : `Saved ${ids.length} score(s).`) + notice,
        replaced,
        ids,
      });
    } catch (error: any) {
      console.error('Error saving scores:', error);
      return res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
