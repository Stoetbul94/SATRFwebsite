import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { sendEmails } from '@/lib/email';
import { membershipApprovedEmail } from '@/lib/emailTemplates';
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';
import { linkExistingMemberRecord } from '@/lib/memberLink';

/**
 * PUT /api/admin/users/[id]/status
 * Body: { status: 'active' | 'rejected' | 'suspended' | 'pending', linkMember?: boolean }
 *
 * Sets the member's approval status AND syncs the Firebase Auth account:
 * only 'active' members are enabled; everyone else is disabled and cannot
 * sign in. This is what makes the registration → approval gate work.
 *
 * linkMember moves the older member record with the same email into this account.
 * Send it only when the admin has confirmed it is the same person.
 */
const VALID = ['active', 'rejected', 'suspended', 'pending'] as const;
type Status = (typeof VALID)[number];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  const { isAdmin, userId: adminId } = await verifyAdminFromToken(token);
  if (!isAdmin) return res.status(403).json({ error: 'Forbidden: Admin access required' });

  const { id } = req.query;
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Invalid user ID' });
  if (req.method !== 'PUT') return res.status(405).json({ error: 'Method not allowed' });

  const status = req.body?.status as Status;
  if (!VALID.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID.join(', ')}` });
  }

  // An admin who suspends their own account cannot log in to undo it.
  if (id === adminId && status !== 'active') {
    return res.status(400).json({ error: 'You cannot suspend or reject your own account.' });
  }

  try {
    const db = getAdminDb();
    const userRef = db.collection('users').doc(id);
    const userDoc = await userRef.get();
    if (!userDoc.exists) return res.status(404).json({ error: 'User not found' });

    const enabled = status === 'active';
    // Only for a first approval, not when a suspended member is let back in.
    const { status: oldStatus, email, firstName } = userDoc.data() ?? {};
    const welcome =
      enabled && ['pending', 'rejected'].includes(oldStatus) && email
        ? { to: email, ...membershipApprovedEmail(firstName || '') }
        : null;
    const linkMember = enabled && req.body?.linkMember === true;

    if (linkMember) {
      const hasLogin = async (uid: string) => {
        try {
          await getAdminAuth().getUser(uid);
          return true;
        } catch (err: any) {
          if (err.code === 'auth/user-not-found') return false;
          throw err;
        }
      };
      const linked = await linkExistingMemberRecord(db, hasLogin, id);
      if (!linked.ok) return res.status(409).json({ error: linked.error });
    }

    // Sync the Firebase Auth account (enable only when active).
    try {
      await getAdminAuth().updateUser(id, { disabled: !enabled });
    } catch (authErr: any) {
      // Don't fail the whole request if the auth record is missing; log it.
      console.warn(`Could not update auth disabled flag for ${id}:`, authErr.message);
    }

    await userRef.update({
      status,
      isActive: enabled,
      ...(enabled ? { approvedBy: adminId, approvedAt: new Date().toISOString() } : {}),
      updatedAt: new Date().toISOString(),
    });

    await db.collection('adminActions').add({
      adminId,
      action: `set_status_${status}`,
      targetId: id,
      ...(linkMember ? { details: { linkedOlderRecord: true } } : {}),
      timestamp: new Date().toISOString(),
    });

    const emailed = welcome ? await sendEmails([welcome]) : 0;

    return res.status(200).json({ success: true, emailed: emailed > 0, message: `Status set to ${status}` });
  } catch (error: any) {
    console.error('Error updating user status:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
