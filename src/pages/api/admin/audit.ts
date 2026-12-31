import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { getAdminDb } from '@/lib/firebaseAdmin';

/** How many entries are shown, and how far back a filtered list looks. */
const SHOWN = 500;
const SEARCHED = 5000;

/** GET /api/admin/audit?action=… — the newest admin actions, optionally of one kind. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const { isAdmin } = await verifyAdminFromToken(token);
  if (!isAdmin) {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const db = getAdminDb();
    const wanted =
      typeof req.query.action === 'string' && req.query.action !== 'all' ? req.query.action : null;

    // Filtered here and not in the query: a filtered and sorted query needs its own database index.
    const snapshot = await db
      .collection('adminActions')
      .orderBy('timestamp', 'desc')
      .limit(wanted ? SEARCHED : SHOWN)
      .get();
    const entries = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, unknown> & { id: string })
      .filter((entry) => !wanted || entry.action === wanted)
      .slice(0, SHOWN);

    const adminIds = Array.from(
      new Set(entries.map((e) => e.adminId).filter((id): id is string => typeof id === 'string' && id !== ''))
    );
    const emails = new Map<string, string | null>();
    if (adminIds.length > 0) {
      const adminDocs = await db.getAll(...adminIds.map((id) => db.collection('users').doc(id)));
      adminDocs.forEach((doc) => emails.set(doc.id, doc.data()?.email ?? null));
    }

    return res.status(200).json({
      actions: entries.map((e) => ({ ...e, adminEmail: emails.get(e.adminId as string) ?? null })),
    });
  } catch (error) {
    console.error('Error fetching audit log:', error);
    return res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
