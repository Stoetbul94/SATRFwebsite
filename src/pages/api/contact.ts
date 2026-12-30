import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { CONTACT_MESSAGES_COLLECTION, contactMessageSchema } from '@/lib/contactMessages';
import { checkToolboxRateLimit, getClientIp } from '@/lib/toolbox/rateLimit';

/**
 * POST /api/contact: saves a public contact message for admins,
 * who read it at /admin/messages.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const parsed = contactMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: 'Please check the form and try again.',
    });
  }

  try {
    const rate = await checkToolboxRateLimit(`contact_${getClientIp(req)}`);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Too many messages. Please try again later.',
      });
    }

    await getAdminDb().collection(CONTACT_MESSAGES_COLLECTION).add({
      ...parsed.data,
      status: 'new',
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({ success: true, message: 'Message received' });
  } catch (error) {
    console.error('Contact API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit contact form. Please try again.',
    });
  }
}
