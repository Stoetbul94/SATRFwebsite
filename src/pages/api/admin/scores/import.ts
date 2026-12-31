import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyScorerFromToken } from '@/lib/admin';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { validateScoreInput } from '@/lib/issf';
import type { ScoreInput } from '@/types/scores';
import { enrichScoreInput, type MemberLookup } from '@/lib/scoreMemberEnrich';
import { saveScores } from '@/lib/saveScores';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const { canScore, userId: adminUid } = await verifyScorerFromToken(token);
    if (!canScore) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const scores: ScoreInput[] = req.body?.scores;
    if (!Array.isArray(scores) || scores.length === 0) {
      return res.status(400).json({ error: 'No scores provided' });
    }
    if (scores.length > 1000) {
      return res.status(400).json({ error: 'Maximum 1000 scores per import' });
    }

    const db = getAdminDb();
    const cache = new Map<string, string | null>();
    const nameCache = new Map<string, MemberLookup | null>();

    const enriched: ScoreInput[] = [];
    for (const raw of scores) {
      enriched.push(await enrichScoreInput(db, { ...raw, source: raw.source ?? 'excel' }, cache, nameCache));
    }

    const errors: { index: number; issues: unknown[] }[] = [];
    enriched.forEach((input, i) => {
      const strict = (input.status ?? 'official') === 'official';
      const result = validateScoreInput(input, { strict });
      if (!result.valid) errors.push({ index: i, issues: result.errors });
    });

    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors,
        summary: { total: scores.length, valid: 0, invalid: scores.length },
      });
    }

    const { ids, replaced, notice } = await saveScores(db, enriched, adminUid, 'import_scores');

    return res.status(200).json({
      success: true,
      message:
        (replaced > 0
          ? `Imported ${ids.length} score(s) and replaced ${replaced} older one(s).`
          : `Imported ${ids.length} score(s).`) + notice,
      notice,
      replaced,
      imported: ids.length,
      ids,
      summary: { total: scores.length, valid: ids.length, invalid: 0 },
    });
  } catch (error) {
    console.error('Score import error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
