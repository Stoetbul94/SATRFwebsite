import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyAdminFromToken } from '@/lib/admin';
import { adminActionLabel } from '@/lib/adminActionLabels';
import { describeHistory } from '@/lib/adminHistory';
import { buildHomeTasks, findNextEvent, type AdminHomeData, type HomeEvent } from '@/lib/adminHome';
import { CONTACT_MESSAGES_COLLECTION } from '@/lib/contactMessages';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { toIsoString } from '@/lib/firestoreSerialize';

/** GET /api/admin/home: what needs doing, the next event and the latest changes. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  const { isAdmin } = await verifyAdminFromToken(token);
  if (!isAdmin) return res.status(403).json({ error: 'Forbidden: Admin access required' });

  try {
    const db = getAdminDb();
    const [users, eventDocs, scoreDocs, messages, log] = await Promise.all([
      db.collection('users').get(),
      db.collection('events').get(),
      db.collection('scores').get(),
      db.collection(CONTACT_MESSAGES_COLLECTION).where('status', '==', 'new').get(),
      db.collection('adminActions').orderBy('timestamp', 'desc').limit(5).get(),
    ]);

    const events: HomeEvent[] = eventDocs.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || 'Event without a name',
        date: toIsoString(data.date) ?? '',
        location: data.location || '',
        status: data.status || 'open',
        registrationDeadline: toIsoString(data.registrationDeadline),
        entries: data.currentParticipants || 0,
      };
    });
    const scores = scoreDocs.docs.map((doc) => doc.data()).filter((score) => !score.deleted);
    const now = new Date();
    const recent = await describeHistory(
      db,
      log.docs.map((doc) => ({ ...doc.data(), id: doc.id }))
    );

    const home: AdminHomeData = {
      tasks: buildHomeTasks({
        now,
        pendingSince: users.docs
          .filter((doc) => doc.data().status === 'pending')
          .map((doc) => toIsoString(doc.data().createdAt) ?? ''),
        newMessages: messages.docs.map((doc) => ({
          subject: doc.data().subject || '',
          createdAt: toIsoString(doc.data().createdAt) ?? '',
        })),
        events,
        eventIdsWithScores: new Set(scores.map((score) => score.eventId).filter(Boolean)),
        provisionalScores: scores.filter((score) => score.status === 'provisional').length,
      }),
      nextEvent: findNextEvent(events, now),
      totals: { members: users.size, events: events.length, scores: scores.length },
      recent: recent.map((entry) => ({
        id: entry.id,
        text: adminActionLabel(entry.action),
        about: entry.about,
        admin: entry.adminName,
        timestamp: entry.timestamp,
      })),
    };
    return res.status(200).json(home);
  } catch (error) {
    console.error('Error loading the admin start page:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
