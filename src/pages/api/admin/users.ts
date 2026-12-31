import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyScorerFromToken } from '@/lib/admin';
import { toIsoString } from '@/lib/firestoreSerialize';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const { isAdmin, canScore } = await verifyScorerFromToken(token);
  if (!canScore) {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }

  if (req.method === 'GET') {
    try {
      // Initialize Firebase Admin SDK
      const { initializeApp, getApps, cert, applicationDefault } = await import('firebase-admin/app');
      const { getFirestore } = await import('firebase-admin/firestore');

      if (!getApps().length) {
        try {
          const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
            ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
            : null;

          if (serviceAccount) {
            initializeApp({
              credential: cert(serviceAccount),
              projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'satrf-website',
            });
          } else {
            try {
              initializeApp({
                credential: applicationDefault(),
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'satrf-website',
              });
            } catch {
              initializeApp({
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'satrf-website',
              });
            }
          }
        } catch (initError) {
          console.error('Firebase Admin initialization error:', initError);
        }
      }

      const db = getFirestore();

      // Unfiltered fetch — orderBy('createdAt') excludes docs missing that field.
      const snapshot = await db.collection('users').limit(1000).get();

      const users = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: toIsoString(data.createdAt ?? data.created_at),
          updatedAt: toIsoString(data.updatedAt ?? data.updated_at),
          lastLoginAt: toIsoString(data.lastLoginAt ?? data.last_login_at),
        };
      });

      users.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      // A scorer only needs names and clubs to choose a shooter, never contact details.
      if (!isAdmin) {
        const names = (users as Record<string, unknown>[]).map((u) => ({
          id: u.id,
          firstName: u.firstName ?? '',
          lastName: u.lastName ?? '',
          club: u.club ?? '',
          membershipType: u.membershipType ?? null,
          status: u.status ?? null,
          isActive: u.isActive !== false,
        }));
        return res.status(200).json({ users: names });
      }

      return res.status(200).json({ users });
    } catch (error: any) {
      console.error('Error fetching users:', error);
      return res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
