import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { CONTACT_MESSAGES_COLLECTION, type ContactMessage } from '@/lib/contactMessages';
import { getAdminDb } from '@/lib/firebaseAdmin';

/** GET /api/admin/messages: the 200 newest contact messages. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  const { isAdmin } = await verifyAdminFromToken(token);
  if (!isAdmin) return res.status(403).json({ error: 'Forbidden: Admin access required' });

  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const snapshot = await getAdminDb()
      .collection(CONTACT_MESSAGES_COLLECTION)
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get();
    const messages = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as ContactMessage);
    return res.status(200).json({ messages });
  } catch (error) {
    console.error('Error listing contact messages:', error);
    return res.status(500).json({ error: 'Failed to load messages' });
  }
}
