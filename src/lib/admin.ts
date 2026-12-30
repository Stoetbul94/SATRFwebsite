/**
 * Server-side admin verification.
 */
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';

export interface AdminVerificationResult {
  isAdmin: boolean;
  email: string | null;
  userId: string | null;
  method?: string; // Which verification method was used
}

const NOT_ADMIN: AdminVerificationResult = {
  isAdmin: false,
  email: null,
  userId: null,
  method: 'none',
};

/**
 * Verify admin status from a Firebase ID token.
 *
 * Nothing in the token is trusted until Firebase has verified its signature.
 * After that, a user is an admin when either:
 * 1. their Firestore user document has the admin role, or
 * 2. their email is verified and listed in ADMIN_EMAILS.
 */
export async function verifyAdminFromToken(token: string): Promise<AdminVerificationResult> {
  let decoded;
  try {
    decoded = await getAdminAuth().verifyIdToken(token);
  } catch {
    return NOT_ADMIN;
  }

  const userId = decoded.uid;
  const email = decoded.email?.toLowerCase() ?? null;

  try {
    const userDoc = await getAdminDb().collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : undefined;
    // Handle both role structures: 'role' (flat) or 'roles.admin' (nested)
    if (userData?.role === 'admin' || userData?.roles?.admin === true) {
      return { isAdmin: true, email, userId, method: 'firebase-admin' };
    }
  } catch (error) {
    console.error('Admin role lookup failed:', error);
  }

  if (decoded.email_verified === true && isEmailAdmin(email)) {
    return { isAdmin: true, email, userId, method: 'email-whitelist' };
  }

  return { isAdmin: false, email, userId, method: 'none' };
}

/**
 * Check if an email is in the ADMIN_EMAILS list. Server-side only.
 * Only pass an email taken from a verified token.
 */
export function isEmailAdmin(email: string | null): boolean {
  if (!email) return false;

  const normalizedEmail = email.toLowerCase().trim();
  const adminEmails = process.env.ADMIN_EMAILS?.split(',').map((e) => e.trim().toLowerCase()) || [];
  return adminEmails.includes(normalizedEmail);
}
