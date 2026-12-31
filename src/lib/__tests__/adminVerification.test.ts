import type { NextApiRequest, NextApiResponse } from 'next';
import autoPromote from '@/pages/api/admin/auto-promote';
import { verifyAdminFromToken } from '@/lib/admin';

const mockVerifyIdToken = jest.fn();
const mockGetUser = jest.fn();

jest.mock('@/lib/firebaseAdmin', () => ({
  getAdminAuth: () => ({ verifyIdToken: mockVerifyIdToken }),
  getAdminDb: () => ({ collection: () => ({ doc: () => ({ get: mockGetUser }) }) }),
}));

const LISTED = 'listed-admin@example.test';
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const forgedToken = `${encode({ alg: 'RS256' })}.${encode({
  email: LISTED,
  email_verified: true,
  user_id: 'attacker',
})}.not-a-signature`;

const userDoc = (data?: object) => ({ exists: Boolean(data), data: () => data });

function mockRes() {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('verifyAdminFromToken', () => {
  const originalAdminEmails = process.env.ADMIN_EMAILS;

  beforeEach(() => {
    process.env.ADMIN_EMAILS = LISTED;
    mockVerifyIdToken.mockReset();
    mockGetUser.mockReset().mockResolvedValue(userDoc());
  });

  afterAll(() => {
    if (originalAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = originalAdminEmails;
  });

  it('rejects a forged token that names a listed admin email', async () => {
    mockVerifyIdToken.mockRejectedValue(new Error('invalid signature'));
    await expect(verifyAdminFromToken(forgedToken)).resolves.toEqual({
      isAdmin: false,
      email: null,
      userId: null,
      method: 'none',
    });
  });

  it('accepts a verified token with a listed, verified email', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'u1', email: LISTED, email_verified: true });
    await expect(verifyAdminFromToken('t')).resolves.toMatchObject({
      isAdmin: true,
      userId: 'u1',
      method: 'email-whitelist',
    });
  });

  it('rejects a listed email that has not been verified', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'u1', email: LISTED, email_verified: false });
    await expect(verifyAdminFromToken('t')).resolves.toMatchObject({ isAdmin: false });
  });

  it.each([{ role: 'admin' }, { role: 'admin', roles: { admin: false } }])(
    'accepts a user whose saved role is admin: %j',
    async (data) => {
      mockVerifyIdToken.mockResolvedValue({ uid: 'u2', email: 'other@example.test' });
      mockGetUser.mockResolvedValue(userDoc(data));
      await expect(verifyAdminFromToken('t')).resolves.toMatchObject({
        isAdmin: true,
        method: 'firebase-admin',
      });
    }
  );

  it('ignores the unprotected roles.admin field', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'u4', email: 'other@example.test' });
    mockGetUser.mockResolvedValue(userDoc({ role: 'user', roles: { admin: true } }));
    await expect(verifyAdminFromToken('t')).resolves.toMatchObject({ isAdmin: false });
  });

  it('rejects an ordinary signed-in user', async () => {
    mockVerifyIdToken.mockResolvedValue({
      uid: 'u3',
      email: 'other@example.test',
      email_verified: true,
    });
    mockGetUser.mockResolvedValue(userDoc({ role: 'user' }));
    await expect(verifyAdminFromToken('t')).resolves.toMatchObject({ isAdmin: false });
  });

  it('auto-promote rejects forged tokens and unverified listed emails', async () => {
    const req = {
      method: 'POST',
      headers: { authorization: `Bearer ${forgedToken}` },
    } as unknown as NextApiRequest;

    mockVerifyIdToken.mockRejectedValueOnce(new Error('invalid signature'));
    const forged = mockRes();
    await autoPromote(req, forged as unknown as NextApiResponse);
    expect(forged.status).toHaveBeenCalledWith(403);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'u1', email: LISTED, email_verified: false });
    const unverified = mockRes();
    await autoPromote(req, unverified as unknown as NextApiResponse);
    expect(unverified.status).toHaveBeenCalledWith(403);
  });
});
