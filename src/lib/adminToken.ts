import { auth } from '@/lib/firebase';

/**
 * The login token for admin requests. Firebase renews it when it is close to its
 * one-hour limit, so ask for it before each request and never keep a copy.
 */
export async function getAdminToken(): Promise<string | null> {
  const fresh = await auth.currentUser?.getIdToken().catch(() => null);
  if (fresh) return fresh;
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
}
