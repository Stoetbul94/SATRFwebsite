import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { CONTACT_MESSAGES_COLLECTION } from '@/lib/contactMessages';
import { getAdminDb } from '@/lib/firebaseAdmin';

/** GET /api/admin/stats: the numbers next to the menu. Asked for on every admin page, so it only counts. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  const { isAdmin } = await verifyAdminFromToken(token);
  if (!isAdmin) return res.status(403).json({ error: 'Forbidden: Admin access required' });

  try {
    const db = getAdminDb();
    const [members, messages] = await Promise.all([
      db.collection('users').where('status', '==', 'pending').count().get(),
      db.collection(CONTACT_MESSAGES_COLLECTION).where('status', '==', 'new').count().get(),
    ]);
    return res.status(200).json({
      pendingMembers: members.data().count,
      newMessages: messages.data().count,
    });
  } catch (error) {
    console.error('Error counting for the admin menu:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
