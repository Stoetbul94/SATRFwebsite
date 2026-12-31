import { getAdminDb } from '@/lib/firebaseAdmin';
import { serializeEventDoc } from '@/lib/firestoreEvents';
import { mapInsightDocToItem } from '@/lib/firingLineContent';
import { buildHomeContent, type HomeContent } from '@/lib/homeContent';
import { getPublishedInsights } from '@/lib/insightsServer';
import type { DashboardStats } from '@/lib/api';
import type { Score } from '@/types/scores';

function parseFirestoreDate(value: unknown): Date | null {
  if (!value) return null;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === 'function') return toDate.call(value);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function effectiveMemberStatus(data: Record<string, unknown>): string {
  if (typeof data.status === 'string' && data.status) return data.status;
  return data.isActive === false ? 'suspended' : 'active';
}

function isInCurrentMonth(date: Date, now = new Date()): boolean {
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

export const FALLBACK_HOME_STATS: DashboardStats = {
  members: 0,
  events: 0,
  scores: 'Real time',
  news: 'Latest',
};

export async function fetchDashboardStatsServer(): Promise<DashboardStats> {
  try {
    const db = getAdminDb();
    const now = new Date();

    const [usersSnapshot, eventsSnapshot] = await Promise.all([
      db.collection('users').get(),
      db.collection('events').get(),
    ]);

    const members = usersSnapshot.docs.filter((doc) => {
      const data = doc.data() as Record<string, unknown>;
      if (data.isTestUser === true || data.isTestAccount === true) return false;
      return effectiveMemberStatus(data) === 'active';
    }).length;

    const events = eventsSnapshot.docs.filter((doc) => {
      const data = doc.data() as Record<string, unknown>;
      if (data.isTestEvent === true) return false;
      const eventDate = parseFirestoreDate(data.date);
      return eventDate ? isInCurrentMonth(eventDate, now) : false;
    }).length;

    return {
      members,
      events,
      scores: 'Real time',
      news: 'Latest',
    };
  } catch (error) {
    console.error('fetchDashboardStatsServer error:', error);
    return FALLBACK_HOME_STATS;
  }
}

/**
 * Reads everything the homepage shows. While the site is running a failed read is
 * thrown, so Next.js keeps serving the last good page instead of an empty one.
 */
export async function fetchHomeContentServer(): Promise<HomeContent> {
  try {
    const db = getAdminDb();
    const [eventsSnapshot, scoresSnapshot, insights] = await Promise.all([
      db.collection('events').get(),
      db.collection('scores').where('status', '==', 'official').get(),
      getPublishedInsights(db, { limit: 10 }),
    ]);

    return buildHomeContent({
      events: eventsSnapshot.docs.map((doc) => serializeEventDoc(doc.id, doc.data())),
      scores: scoresSnapshot.docs.map(
        (doc) => ({ ...doc.data(), id: doc.id }) as Score & { deleted?: boolean }
      ),
      insights: insights.map(mapInsightDocToItem),
    });
  } catch (error) {
    console.error('fetchHomeContentServer error:', error);
    const building = process.env.NEXT_PHASE === 'phase-production-build';
    if (process.env.NODE_ENV === 'production' && !building) throw error;
    return buildHomeContent({ events: [], scores: [], insights: [] });
  }
}
