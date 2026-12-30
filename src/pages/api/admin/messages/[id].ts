import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { CONTACT_MESSAGES_COLLECTION } from '@/lib/contactMessages';
import { getAdminDb } from '@/lib/firebaseAdmin';

/** PATCH /api/admin/messages/[id]: body { status: 'new' | 'handled' } */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  const { isAdmin, userId } = await verifyAdminFromToken(token);
  if (!isAdmin) return res.status(403).json({ error: 'Forbidden: Admin access required' });

  if (req.method !== 'PATCH') return res.status(405).json({ error: 'Method not allowed' });

  const { id } = req.query;
  const status = req.body?.status;
  if (typeof id !== 'string' || (status !== 'new' && status !== 'handled')) {
    return res.status(400).json({ error: 'A message id and a valid status are required' });
  }

  try {
    const ref = getAdminDb().collection(CONTACT_MESSAGES_COLLECTION).doc(id);
    if (!(await ref.get()).exists) return res.status(404).json({ error: 'Message not found' });

    await ref.update({ status, updatedAt: new Date().toISOString(), updatedBy: userId });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error updating contact message:', error);
    return res.status(500).json({ error: 'Failed to update message' });
  }
}
