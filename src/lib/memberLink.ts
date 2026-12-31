import type { Firestore } from 'firebase-admin/firestore';
import { Timestamp } from 'firebase-admin/firestore';
import { deriveAgeCategory } from '@/lib/memberFields';
import { compareNames, type NameMatch } from '@/lib/nameMatch';
import { formatScoreTotalDisplay } from '@/lib/rankingsDisplay';
import { normalizeEmail } from '@/lib/registrations';
import type { Score, ScoreStage } from '@/types/scores';

export interface SignupMemberFields {
  firstName: string;
  lastName: string;
  email: string;
  membershipType: 'junior' | 'senior' | 'veteran';
  club: string;
  province: string;
  dateOfBirth: string;
  phone: string;
  disciplines?: string[];
}

/** Find an existing Firestore member record by email (users collection). */
export async function findExistingMemberByEmail(
  db: Firestore,
  email: string
): Promise<FirebaseFirestore.QueryDocumentSnapshot | null> {
  const snap = await db.collection('users').where('email', '==', email).limit(5).get();
  if (snap.empty) return null;

  // Prefer a legacy record (doc id differs from stored authUid) or any unlinked record.
  const unlinked = snap.docs.find((doc) => {
    const data = doc.data();
    const authUid = data.authUid as string | undefined;
    return !authUid || authUid !== doc.id;
  });
  return unlinked ?? snap.docs[0];
}

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** Merge signup data into an existing member doc — fill gaps only, preserve admin data. */
export function mergeMemberData(
  existing: FirebaseFirestore.DocumentData,
  signup: SignupMemberFields,
  authUid: string,
  now: string
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...existing };

  const fillIfEmpty = (key: string, value: unknown) => {
    if (isEmpty(value)) return;
    if (isEmpty(merged[key])) merged[key] = value;
  };

  fillIfEmpty('firstName', signup.firstName.trim());
  fillIfEmpty('lastName', signup.lastName.trim());
  fillIfEmpty('club', signup.club.trim());
  fillIfEmpty('membershipType', signup.membershipType);
  fillIfEmpty('province', signup.province);
  fillIfEmpty('dateOfBirth', signup.dateOfBirth);
  fillIfEmpty('phone', signup.phone.trim());
  fillIfEmpty('phoneNumber', signup.phone.trim());

  if (isEmpty(merged.disciplines) && signup.disciplines?.length) {
    merged.disciplines = signup.disciplines;
  }

  if (isEmpty(merged.ageCategory)) {
    merged.ageCategory = deriveAgeCategory(signup.dateOfBirth);
  }

  merged.id = authUid;
  merged.authUid = authUid;
  merged.email = signup.email;
  merged.updatedAt = now;

  if (!merged.createdAt) merged.createdAt = now;
  if (!merged.role) merged.role = 'user';
  if (!merged.status) merged.status = 'pending';
  if (merged.isActive === undefined) merged.isActive = true;
  if (merged.emailConfirmed === undefined) merged.emailConfirmed = false;
  if (merged.loginCount === undefined) merged.loginCount = 0;

  return merged;
}

const BATCH_LIMIT = 450;

/** Re-key scores (and other refs) from a legacy member doc id to the new Auth uid. */
export async function migrateMemberReferences(
  db: Firestore,
  oldDocId: string,
  newUid: string
): Promise<void> {
  if (oldDocId === newUid) return;

  const scoresSnap = await db.collection('scores').where('userId', '==', oldDocId).get();

  let batch = db.batch();
  let ops = 0;

  const commitIfNeeded = async () => {
    if (ops === 0) return;
    await batch.commit();
    batch = db.batch();
    ops = 0;
  };

  for (const scoreDoc of scoresSnap.docs) {
    batch.update(scoreDoc.ref, { userId: newUid });
    ops += 1;
    if (ops >= BATCH_LIMIT) await commitIfNeeded();
  }

  // eventRegistrations (legacy name on some deployments)
  for (const collectionName of ['eventRegistrations', 'registrations']) {
    try {
      const regSnap = await db.collection(collectionName).where('userId', '==', oldDocId).get();
      for (const regDoc of regSnap.docs) {
        batch.update(regDoc.ref, { userId: newUid });
        ops += 1;
        if (ops >= BATCH_LIMIT) await commitIfNeeded();
      }
    } catch {
      /* collection may not exist */
    }
  }

  await commitIfNeeded();
}

export type LinkMemberResult = { ok: true } | { ok: false; error: string };

/**
 * Move an older member record that has no login into a newly approved account.
 * Call only after an admin has confirmed that both belong to the same person.
 */
export async function linkExistingMemberRecord(
  db: Firestore,
  hasLogin: (userId: string) => Promise<boolean>,
  userId: string
): Promise<LinkMemberResult> {
  const userRef = db.collection('users').doc(userId);
  const account = (await userRef.get()).data();
  const oldId = typeof account?.linkCandidateId === 'string' ? account.linkCandidateId : '';
  if (!account || !oldId || oldId === userId) {
    return { ok: false, error: 'There is no older member record to link' };
  }

  const oldRef = db.collection('users').doc(oldId);
  const old = (await oldRef.get()).data();
  if (!old) return { ok: false, error: 'The older member record no longer exists' };
  if (normalizeEmail(String(old.email || '')) !== normalizeEmail(String(account.email || ''))) {
    return { ok: false, error: 'The older member record now has a different email address' };
  }
  if (await hasLogin(oldId)) {
    return { ok: false, error: 'The older member record already has its own login' };
  }

  const merged = mergeMemberData(
    old,
    {
      firstName: String(account.firstName || ''),
      lastName: String(account.lastName || ''),
      email: String(account.email || ''),
      membershipType: account.membershipType,
      club: String(account.club || ''),
      province: String(account.province || ''),
      dateOfBirth: String(account.dateOfBirth || ''),
      phone: String(account.phone || ''),
      disciplines: account.disciplines,
    },
    userId,
    new Date().toISOString()
  );
  // Linking never hands over admin rights or approval.
  delete merged.roles;
  delete merged.admin;
  delete merged.linkCandidateId;
  merged.role = 'user';
  merged.status = account.status ?? 'pending';
  merged.linkedFromMemberId = oldId;

  await userRef.set(merged);
  await migrateMemberReferences(db, oldId, userId);
  await oldRef.delete();
  return { ok: true };
}

export interface MemberLinkProfile {
  userId: string;
  firstName: string;
  lastName: string;
  club?: string;
  email?: string;
}

export interface LinkableScorePreview {
  id: string;
  shooterName: string;
  club: string;
  eventName: string;
  date: string;
  discipline: string;
  /** "similar" names need an admin to look at them. */
  match: NameMatch;
  clubMismatch?: boolean;
}

export interface LinkableRegistrationPreview {
  id: string;
  eventTitle: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface LinkedScorePreview {
  id: string;
  shooterName: string;
  club: string;
  eventName: string;
  date: string;
  discipline: string;
  stage: ScoreStage;
  totalDisplay: string;
}

export function linkedScorePreviewFromData(
  id: string,
  data: Record<string, unknown>
): LinkedScorePreview {
  const stage = (data.stage as ScoreStage | undefined) ?? 'qualification';
  const scoreLike = {
    decimalTotal: data.decimalTotal as number | undefined,
    integerTotal: data.integerTotal as number | undefined,
    positions: data.positions as Score['positions'],
    discipline: String(data.discipline || ''),
    stage,
  };
  return {
    id,
    shooterName: String(data.shooterName || ''),
    club: String(data.club || ''),
    eventName: String(data.eventName || ''),
    date: String(data.date || ''),
    discipline: String(data.discipline || ''),
    stage,
    totalDisplay: formatScoreTotalDisplay(scoreLike as Pick<Score, 'decimalTotal' | 'integerTotal' | 'positions' | 'discipline' | 'stage'>),
  };
}

export function filterScoresByLinkStatus<T extends { userId?: string | null }>(
  scores: T[],
  link: 'all' | 'linked' | 'unlinked'
): T[] {
  if (link === 'linked') return scores.filter((s) => Boolean(s.userId));
  if (link === 'unlinked') return scores.filter((s) => !s.userId);
  return scores;
}

export function memberDisplayName(user: { firstName?: string; lastName?: string }): string {
  return `${(user.firstName || '').trim()} ${(user.lastName || '').trim()}`.trim();
}

export function matchScoreToMember(
  score: {
    shooterName?: string;
    club?: string;
    userId?: string | null;
    deleted?: boolean;
  },
  member: { firstName?: string; lastName?: string; club?: string }
): NameMatch | null {
  if (score.deleted || score.userId) return null;
  return compareNames(score.shooterName || '', memberDisplayName(member));
}

export function scoreClubDiffersFromMember(
  score: { club?: string },
  member: { club?: string }
): boolean {
  const memberClub = (member.club || '').trim().toLowerCase();
  const scoreClub = (score.club || '').trim().toLowerCase();
  if (!memberClub || !scoreClub) return false;
  return memberClub !== scoreClub;
}

function toScorePreview(
  id: string,
  data: Record<string, unknown>,
  member: MemberLinkProfile,
  match: NameMatch
): LinkableScorePreview {
  const score = {
    shooterName: String(data.shooterName || ''),
    club: String(data.club || ''),
  };
  return {
    id,
    ...score,
    eventName: String(data.eventName || ''),
    date: String(data.date || ''),
    discipline: String(data.discipline || ''),
    match,
    clubMismatch: scoreClubDiffersFromMember(score, member),
  };
}

function toRegistrationPreview(id: string, data: Record<string, unknown>): LinkableRegistrationPreview {
  const toIso = (d: unknown): string => {
    if (!d) return '';
    if (typeof d === 'object' && d !== null && 'toDate' in d) {
      return (d as { toDate: () => Date }).toDate().toISOString();
    }
    return typeof d === 'string' ? d : '';
  };

  return {
    id,
    eventTitle: String(data.eventTitle || ''),
    name: String(data.name || ''),
    email: String(data.email || ''),
    createdAt: toIso(data.createdAt),
  };
}

/** Find scores without an account whose name is the same as, or close to, the member's name. */
export async function findUnlinkedScoresForMember(
  db: Firestore,
  member: MemberLinkProfile
): Promise<LinkableScorePreview[]> {
  const snap = await db.collection('scores').where('userId', '==', null).get();
  return snap.docs
    .flatMap((doc) => {
      const data = doc.data() as Record<string, unknown>;
      const match = matchScoreToMember(data, member);
      return match ? [toScorePreview(doc.id, data, member, match)] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Find scores already linked to a member account. */
export async function findLinkedScoresForMember(
  db: Firestore,
  userId: string
): Promise<LinkedScorePreview[]> {
  const snap = await db.collection('scores').where('userId', '==', userId).get();
  return snap.docs
    .filter((doc) => !(doc.data() as Record<string, unknown>).deleted)
    .map((doc) => linkedScorePreviewFromData(doc.id, doc.data() as Record<string, unknown>))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

/** Find registrations already linked to a member account. */
export async function findLinkedRegistrationsForMember(
  db: Firestore,
  userId: string
): Promise<LinkableRegistrationPreview[]> {
  const snap = await db.collection('registrations').where('memberId', '==', userId).get();
  return snap.docs.map((doc) => toRegistrationPreview(doc.id, doc.data() as Record<string, unknown>));
}

/** Find guest registrations for the member's email. */
export async function findUnlinkedRegistrationsForMember(
  db: Firestore,
  member: MemberLinkProfile
): Promise<LinkableRegistrationPreview[]> {
  const email = member.email?.trim();
  if (!email) return [];

  const normalized = normalizeEmail(email);
  const snap = await db.collection('registrations').where('email', '==', normalized).get();

  return snap.docs
    .filter((doc) => {
      const data = doc.data();
      return !data.memberId;
    })
    .map((doc) => toRegistrationPreview(doc.id, doc.data() as Record<string, unknown>));
}

export async function linkScoresToMember(
  db: Firestore,
  userId: string,
  scoreIds: string[]
): Promise<number> {
  if (scoreIds.length === 0) return 0;

  const now = new Date().toISOString();
  let batch = db.batch();
  let ops = 0;
  let linked = 0;

  const commitIfNeeded = async () => {
    if (ops === 0) return;
    await batch.commit();
    batch = db.batch();
    ops = 0;
  };

  for (const scoreId of scoreIds) {
    const ref = db.collection('scores').doc(scoreId);
    const doc = await ref.get();
    if (!doc.exists) continue;
    const data = doc.data() as Record<string, unknown>;
    if (data.deleted || data.userId) continue;

    batch.update(ref, { userId, updatedAt: now });
    ops += 1;
    linked += 1;
    if (ops >= BATCH_LIMIT) await commitIfNeeded();
  }

  await commitIfNeeded();
  return linked;
}

export async function linkRegistrationsByEmail(
  db: Firestore,
  userId: string,
  email: string
): Promise<number> {
  const normalized = normalizeEmail(email);
  if (!normalized) return 0;

  const snap = await db.collection('registrations').where('email', '==', normalized).get();
  const toLink = snap.docs.filter((doc) => !doc.data().memberId);
  if (toLink.length === 0) return 0;

  let batch = db.batch();
  let ops = 0;
  let linked = 0;

  const commitIfNeeded = async () => {
    if (ops === 0) return;
    await batch.commit();
    batch = db.batch();
    ops = 0;
  };

  for (const doc of toLink) {
    batch.update(doc.ref, {
      memberId: userId,
      isMember: true,
      updatedAt: Timestamp.now(),
    });
    ops += 1;
    linked += 1;
    if (ops >= BATCH_LIMIT) await commitIfNeeded();
  }

  await commitIfNeeded();
  return linked;
}

export function memberProfileFromUserDoc(
  userId: string,
  data: Record<string, unknown>
): MemberLinkProfile {
  return {
    userId,
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    club: typeof data.club === 'string' ? data.club : '',
    email: typeof data.email === 'string' ? data.email : '',
  };
}
