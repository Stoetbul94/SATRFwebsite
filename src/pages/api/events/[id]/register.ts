import type { NextApiRequest, NextApiResponse } from 'next';
import { Timestamp } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { isEmailEnabled, sendEmails } from '@/lib/email';
import { entryReceivedEmail } from '@/lib/emailTemplates';
import { parseEntryFee } from '@/lib/eventDisciplines';
import { readOptionalEventFields } from '@/lib/eventDocuments/eventFields';
import { toEmailEvent } from '@/lib/newEventNews';
import { checkToolboxRateLimit, getClientIp } from '@/lib/toolbox/rateLimit';
import {
  findDuplicateRegistration,
  isEventRegistrationOpen,
  resolveMemberByEmail,
  resolvePaymentMethod,
  syncEventRegistrationCount,
  validateRegistrationInput,
} from '@/lib/registrations';

/**
 * POST /api/events/[id]/register — public guest registration (no auth).
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Event ID is required' });
  }

  try {
    const validation = validateRegistrationInput((req.body ?? {}) as Record<string, unknown>);
    if (!validation.ok || !validation.data) {
      return res.status(400).json({ error: validation.errors.join('; ') });
    }

    const db = getAdminDb();
    const eventDoc = await db.collection('events').doc(id).get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data() as Record<string, unknown>;
    const eventTitle = String(eventData.title || '');
    const price = parseEntryFee(eventData.price);
    const payfastUrl = typeof eventData.payfastUrl === 'string' ? eventData.payfastUrl : null;
    const eftInstructions =
      typeof eventData.eftInstructions === 'string' ? eventData.eftInstructions : null;

    const currentCount = await syncEventRegistrationCount(db, id);
    const openCheck = isEventRegistrationOpen({
      status: String(eventData.status || 'open'),
      maxParticipants: Number(eventData.maxParticipants) || 0,
      currentParticipants: currentCount,
      date: eventData.date
        ? typeof eventData.date === 'object' && eventData.date !== null && 'toDate' in eventData.date
          ? (eventData.date as { toDate: () => Date }).toDate().toISOString()
          : String(eventData.date)
        : null,
      registrationDeadline: readOptionalEventFields(eventData).registrationDeadline,
    });

    if (!openCheck.open) {
      return res.status(403).json({ error: openCheck.reason || 'Registration is not available' });
    }

    const paymentMethod = resolvePaymentMethod({ price, payfastUrl, eftInstructions });

    const existing = await findDuplicateRegistration(db, id, validation.data.email);
    if (existing) {
      // Anyone can type any email here, so never send back the saved entry.
      return res.status(200).json({
        success: true,
        alreadyRegistered: true,
        paymentMethod,
        payfastUrl: payfastUrl || null,
        eftInstructions: eftInstructions || null,
        message: 'There is already an entry for this event with this email address',
      });
    }

    const member = await resolveMemberByEmail(db, validation.data.email);

    const docRef = await db.collection('registrations').add({
      eventId: id,
      eventTitle,
      name: validation.data.name,
      email: validation.data.email,
      club: validation.data.club,
      phone: validation.data.phone || null,
      discipline: validation.data.discipline || null,
      createdAt: Timestamp.now(),
      paid: paymentMethod === 'free',
      isMember: member.isMember,
      memberId: member.memberId,
      paymentMethod,
      status: 'registered',
    });

    await syncEventRegistrationCount(db, id);

    await emailEntrant(req, validation.data.email, () =>
      entryReceivedEmail(toEmailEvent(id, eventData), { method: paymentMethod, eftInstructions })
    );

    return res.status(201).json({
      success: true,
      registrationId: docRef.id,
      paymentMethod,
      payfastUrl: payfastUrl || null,
      eftInstructions: eftInstructions || null,
      message:
        paymentMethod === 'payfast'
          ? 'Registration saved — redirecting to payment'
          : paymentMethod === 'eft'
            ? 'Registration saved — see EFT instructions below'
            : 'You are registered for this event',
    });
  } catch (error: unknown) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Failed to register. Please try again later.' });
  }
}

/** The entry is already saved, so a problem with the email must not show as a failed entry. */
async function emailEntrant(req: NextApiRequest, to: string, write: () => ReturnType<typeof entryReceivedEmail>) {
  if (!isEmailEnabled()) return;
  try {
    // Anyone can type any address here, so the number of emails per visitor is limited.
    const rate = await checkToolboxRateLimit(`entry_email_${getClientIp(req)}`);
    if (rate.allowed) await sendEmails([{ to, ...write() }]);
  } catch (error) {
    console.error('Entry email failed:', error instanceof Error ? error.message : 'unknown error');
  }
}
