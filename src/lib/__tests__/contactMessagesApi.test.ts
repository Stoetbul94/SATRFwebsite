import type { NextApiRequest, NextApiResponse } from 'next';
import contact from '@/pages/api/contact';
import listMessages from '@/pages/api/admin/messages';
import updateMessage from '@/pages/api/admin/messages/[id]';
import { verifyAdminFromToken } from '@/lib/admin';
import { checkToolboxRateLimit } from '@/lib/toolbox/rateLimit';

const mockAdd = jest.fn();
const mockList = jest.fn();
const mockGetDoc = jest.fn();
const mockUpdate = jest.fn();

jest.mock('@/lib/admin', () => ({ verifyAdminFromToken: jest.fn() }));
jest.mock('@/lib/toolbox/rateLimit', () => ({
  checkToolboxRateLimit: jest.fn(),
  getClientIp: () => '192.0.2.1',
}));
jest.mock('@/lib/firebaseAdmin', () => ({
  getAdminDb: () => ({
    collection: () => ({
      add: mockAdd,
      orderBy: () => ({ limit: () => ({ get: mockList }) }),
      doc: () => ({ get: mockGetDoc, update: mockUpdate }),
    }),
  }),
}));

const mockVerify = verifyAdminFromToken as jest.Mock;
const mockRate = checkToolboxRateLimit as jest.Mock;

const validBody = {
  name: 'Test Person',
  email: 'person@example.test',
  subject: 'Question about entries',
  category: 'general',
  priority: 'medium',
  message: 'How do I enter the next event?',
};

async function call(handler: typeof contact, req: object) {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  await handler(
    { headers: {}, query: {}, ...req } as unknown as NextApiRequest,
    res as unknown as NextApiResponse
  );
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}

beforeEach(() => {
  jest.resetAllMocks();
  mockRate.mockResolvedValue({ allowed: true });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/contact', () => {
  it('saves a valid message as new, without extra fields', async () => {
    const { status, body } = await call(contact, {
      method: 'POST',
      body: { ...validBody, status: 'handled', userAgent: 'x' },
    });
    expect(status).toBe(201);
    expect(body.success).toBe(true);
    expect(mockAdd).toHaveBeenCalledWith({
      ...validBody,
      status: 'new',
      createdAt: expect.any(String),
    });
  });

  it('rejects invalid and oversized messages', async () => {
    for (const change of [{ email: 'nope' }, { message: '' }, { message: 'x'.repeat(5001) }]) {
      const { status } = await call(contact, { method: 'POST', body: { ...validBody, ...change } });
      expect(status).toBe(400);
    }
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('limits repeated messages', async () => {
    mockRate.mockResolvedValue({ allowed: false });
    expect((await call(contact, { method: 'POST', body: validBody })).status).toBe(429);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('does not claim success when saving fails', async () => {
    mockAdd.mockRejectedValue(new Error('unavailable'));
    const { status, body } = await call(contact, { method: 'POST', body: validBody });
    expect(status).toBe(500);
    expect(body.success).toBe(false);
  });
});

describe('admin messages API', () => {
  const headers = { authorization: 'Bearer token' };

  it('requires an admin', async () => {
    expect((await call(listMessages, { method: 'GET' })).status).toBe(401);
    mockVerify.mockResolvedValue({ isAdmin: false });
    expect((await call(listMessages, { method: 'GET', headers })).status).toBe(403);
    expect((await call(updateMessage, { method: 'PATCH', headers })).status).toBe(403);
    expect(mockList).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('lists messages for an admin', async () => {
    mockVerify.mockResolvedValue({ isAdmin: true, userId: 'a1' });
    mockList.mockResolvedValue({ docs: [{ id: 'm1', data: () => ({ ...validBody }) }] });
    const { status, body } = await call(listMessages, { method: 'GET', headers });
    expect(status).toBe(200);
    expect(body.messages).toEqual([{ ...validBody, id: 'm1' }]);
  });

  it('marks a message as handled', async () => {
    mockVerify.mockResolvedValue({ isAdmin: true, userId: 'a1' });
    mockGetDoc.mockResolvedValue({ exists: true });
    const { status } = await call(updateMessage, {
      method: 'PATCH',
      headers,
      query: { id: 'm1' },
      body: { status: 'handled' },
    });
    expect(status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'handled', updatedBy: 'a1' })
    );
  });
});
