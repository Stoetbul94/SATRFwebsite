import { randomBytes } from 'crypto';
import { isEventOver } from '@/lib/adminHome';
import { isEmailEnabled, sendEmails } from '@/lib/email';
import { newEventEmail, type EmailEvent } from '@/lib/emailTemplates';
import { toIsoString } from '@/lib/firestoreSerialize';
import { createNotification } from '@/lib/notifications/repository';
import { absoluteUrl } from '@/lib/siteUrl';

export function toEmailEvent(id: string, data: Record<string, unknown>): EmailEvent {
  return {
    id,
    title: String(data.title || 'SATRF event'),
    date: toIsoString(data.date),
    location: String(data.location || ''),
    registrationDeadline: toIsoString(data.registrationDeadline),
  };
}

/** Puts a new event in every member's notifications and emails those who did not opt out. */
export async function tellMembersAboutEvent(
  db: FirebaseFirestore.Firestore,
  event: EmailEvent,
  createdBy: string | null
): Promise<{ told: boolean; emailed: number }> {
  if (!event.date || isEventOver(event.date, new Date())) return { told: false, emailed: 0 };

  await createNotification(db, {
    type: 'entries-open',
    title: `New event: ${event.title}`,
    message: 'A new event has been added. Open it for the details and to enter.',
    href: `/events/${event.id}`,
    eventId: event.id,
    audience: { type: 'all-website-users' },
    createdBy,
    sourceType: 'event-created',
    sourceId: event.id,
    status: 'published',
  });
  if (!isEmailEnabled()) return { told: true, emailed: 0 };

  const members = (await db.collection('users').where('status', '==', 'active').get()).docs.filter(
    (doc) => doc.data().email && doc.data().eventEmails !== false
  );

  // Each member has a secret code, so that the link to stop these emails works without logging in.
  const codes = new Map<string, string>();
  const batch = db.batch();
  let missing = 0;
  for (const doc of members) {
    const saved = doc.data().emailCode;
    const code = typeof saved === 'string' && saved ? saved : randomBytes(24).toString('hex');
    codes.set(doc.id, code);
    if (code !== saved) {
      batch.update(doc.ref, { emailCode: code });
      missing += 1;
    }
  }
  if (missing > 0) await batch.commit();

  const emailed = await sendEmails(
    members.map((doc) => ({
      to: doc.data().email,
      ...newEventEmail(
        event,
        doc.data().firstName || '',
        absoluteUrl(`/api/event-emails?member=${encodeURIComponent(doc.id)}&code=${codes.get(doc.id)}`)
      ),
    }))
  );
  return { told: true, emailed };
}
