export interface HistoryEntry {
  id: string;
  adminId?: string | null;
  action: string;
  targetId?: string;
  details?: Record<string, unknown> | null;
  timestamp: string;
  adminEmail: string | null;
  adminName: string;
  /** Who or what it was about, in words. Empty when that is not known. */
  about: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const isAboutEvent = (action: string) => /^(create|update|delete)_event$/.test(action);
const isAboutMember = (action: string) =>
  /^set_status_|user|^link_member|^self_promote/.test(action);

/** Adds the names of the admin and of the member, event or shooter to raw log entries. */
export async function describeHistory(
  db: FirebaseFirestore.Firestore,
  entries: (Record<string, unknown> & { id: string })[]
): Promise<HistoryEntry[]> {
  const ids = new Set<string>();
  const eventIds = new Set<string>();
  for (const entry of entries) {
    if (text(entry.adminId)) ids.add(text(entry.adminId));
    if (isAboutMember(text(entry.action)) && text(entry.targetId)) ids.add(text(entry.targetId));
    if (isAboutEvent(text(entry.action)) && text(entry.targetId)) eventIds.add(text(entry.targetId));
  }

  const load = async (collection: string, wanted: Set<string>) => {
    const docs =
      wanted.size > 0 ? await db.getAll(...Array.from(wanted, (id) => db.collection(collection).doc(id))) : [];
    return new Map(docs.map((doc) => [doc.id, doc.data()]));
  };
  const [people, events] = await Promise.all([load('users', ids), load('events', eventIds)]);
  const nameOf = (id: string) => {
    const person = people.get(id);
    return `${text(person?.firstName)} ${text(person?.lastName)}`.trim() || text(person?.email);
  };

  return entries.map((entry) => {
    const details = (entry.details ?? {}) as Record<string, unknown>;
    const newRole = entry.action === 'change_user_role' ? text(details.role).replace('_', ' ') : '';
    const about = isAboutMember(text(entry.action))
      ? [nameOf(text(entry.targetId)), newRole && `now ${newRole}`].filter(Boolean).join(', ')
      : [text(details.shooterName), text(details.title) || text(details.eventName) || text(events.get(text(entry.targetId))?.title) || text(details.name)]
          .filter(Boolean)
          .join(', ');
    return {
      ...(entry as unknown as HistoryEntry),
      adminEmail: text(people.get(text(entry.adminId))?.email) || null,
      adminName: nameOf(text(entry.adminId)) || 'Unknown',
      about,
    };
  });
}
