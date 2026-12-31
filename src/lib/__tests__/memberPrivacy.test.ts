import { readFileSync } from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import enterEvent from '@/pages/api/events/[id]/register';
import signUp from '@/pages/api/auth/register';
import setStatus from '@/pages/api/admin/users/[id]/status';
import { verifyAdminFromToken } from '@/lib/admin';

type Doc = Record<string, any>;
const mockStore: Record<string, Map<string, Doc>> = {};
const mockAuth = { createUser: jest.fn(), updateUser: jest.fn(), getUser: jest.fn() };

/** Small in-memory stand-in for the parts of Firestore these handlers use. */
const mockDb: any = {
  collection: (name: string) => {
    const docs = (mockStore[name] ??= new Map());
    const snap = (id: string) => ({
      id,
      ref: ref(id),
      exists: docs.has(id),
      data: () => (docs.has(id) ? { ...docs.get(id) } : undefined),
    });
    const ref = (id: string): any => ({
      id,
      get: async () => snap(id),
      set: async (d: Doc, o?: { merge?: boolean }) =>
        void docs.set(id, o?.merge ? { ...docs.get(id), ...d } : { ...d }),
      update: async (d: Doc) => void docs.set(id, { ...docs.get(id), ...d }),
      delete: async () => void docs.delete(id),
    });
    const query = (filters: [string, unknown][]): any => ({
      where: (field: string, _op: string, value: unknown) => query([...filters, [field, value]]),
      limit: () => query(filters),
      get: async () => {
        const found = Array.from(docs.entries())
          .filter(([, d]) => filters.every(([f, v]) => d[f] === v))
          .map(([id]) => snap(id));
        return { docs: found, empty: found.length === 0, size: found.length };
      },
    });
    return {
      ...query([]),
      doc: ref,
      add: async (d: Doc) => {
        const id = `${name}-${docs.size + 1}`;
        docs.set(id, d);
        return ref(id);
      },
    };
  },
  batch: () => {
    const work: (() => Promise<void>)[] = [];
    return {
      update: (r: any, d: Doc) => void work.push(() => r.update(d)),
      commit: async () => {
        for (const w of work) await w();
      },
    };
  },
};

jest.mock('@/lib/admin', () => ({ verifyAdminFromToken: jest.fn() }));
jest.mock('@/lib/firebaseAdmin', () => ({
  getAdminDb: () => mockDb,
  getAdminAuth: () => mockAuth,
}));

async function call(handler: any, req: object) {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  await handler(
    { headers: { authorization: 'Bearer t' }, query: {}, ...req } as unknown as NextApiRequest,
    res as unknown as NextApiResponse
  );
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}

const seed = (name: string, docs: Record<string, Doc>) => {
  mockStore[name] = new Map(Object.entries(docs));
};
const user = (id: string) => mockStore.users.get(id);

const oldMember = {
  firstName: 'Example',
  lastName: 'Member',
  email: 'member@example.test',
  club: 'Old Club',
  phone: '+27 11 000 0000',
  role: 'admin',
  roles: { admin: true },
  status: 'active',
};

const signUpBody = {
  firstName: 'Someone',
  lastName: 'Else',
  email: 'Member@example.test',
  password: 'long-enough-1',
  membershipType: 'senior',
  club: 'New Club',
  province: 'Gauteng',
  dateOfBirth: '1990-01-15',
  phone: '+27 11 222 3333',
};

beforeEach(() => {
  Object.keys(mockStore).forEach((k) => delete mockStore[k]);
  jest.resetAllMocks();
  mockAuth.createUser.mockResolvedValue({ uid: 'new-uid' });
  mockAuth.getUser.mockRejectedValue({ code: 'auth/user-not-found' });
  (verifyAdminFromToken as jest.Mock).mockResolvedValue({ isAdmin: true, userId: 'admin-1' });
});

describe('entering an event', () => {
  const entry = { name: 'Typed Name', email: 'member@example.test', club: 'Typed Club' };
  beforeEach(() => {
    seed('events', { e1: { title: 'Prone', status: 'open', price: 0, date: '2999-01-01' } });
    seed('users', { m1: { ...oldMember } });
  });

  it('does not reveal a saved entry to someone who types its email address', async () => {
    seed('registrations', {
      r1: { ...oldMember, eventId: 'e1', status: 'registered', name: 'Example Member', memberId: 'm1' },
    });
    const { status, body } = await call(enterEvent, { method: 'POST', query: { id: 'e1' }, body: entry });

    expect(status).toBe(200);
    expect(body.alreadyRegistered).toBe(true);
    const text = JSON.stringify(body);
    for (const secret of ['+27 11 000 0000', 'Example Member', 'Old Club', 'm1', 'r1']) {
      expect(text).not.toContain(secret);
    }
    expect(mockStore.registrations.size).toBe(1);
  });

  it('saves a new entry without telling the sender who the member is', async () => {
    const { status, body } = await call(enterEvent, { method: 'POST', query: { id: 'e1' }, body: entry });

    expect(status).toBe(201);
    expect(JSON.stringify(body)).not.toMatch(/memberId|isMember|m1/);
    expect(Array.from(mockStore.registrations.values())[0]).toMatchObject({
      name: 'Typed Name',
      memberId: 'm1',
      status: 'registered',
    });
  });

  it('refuses an entry after the closing time, even when sent straight to the server', async () => {
    seed('events', {
      e1: { title: 'Prone', status: 'open', price: 0, date: '2999-01-01', registrationDeadline: '2020-01-01T21:59:00Z' },
    });
    const { status, body } = await call(enterEvent, { method: 'POST', query: { id: 'e1' }, body: entry });

    expect(status).toBe(403);
    expect(body.error).toBe('Entries for this event have closed');
    expect(mockStore.registrations?.size ?? 0).toBe(0);
  });
});

describe('signing up with an email that an older member record has', () => {
  beforeEach(() => {
    seed('users', { old: { ...oldMember } });
    seed('scores', { s1: { userId: 'old' }, s2: { userId: 'other' } });
  });

  it('leaves the older record and its scores alone, and does not mention it', async () => {
    const { status, body } = await call(signUp, { method: 'POST', body: signUpBody });

    expect(status).toBe(201);
    expect(JSON.stringify(body)).not.toMatch(/link/i);
    expect(user('old')).toEqual(oldMember);
    expect(mockStore.scores.get('s1')).toEqual({ userId: 'old' });
    expect(user('new-uid')).toMatchObject({
      firstName: 'Someone',
      role: 'user',
      status: 'pending',
      linkCandidateId: 'old',
    });
  });

  const approve = (body: object) =>
    call(setStatus, { method: 'PUT', query: { id: 'new-uid' }, body: { status: 'active', ...body } });

  it('approves without linking unless the admin asks for it', async () => {
    await call(signUp, { method: 'POST', body: signUpBody });
    expect((await approve({})).status).toBe(200);
    expect(user('new-uid')).toMatchObject({ firstName: 'Someone', status: 'active' });
    expect(user('old')).toEqual(oldMember);
  });

  it('links when the admin confirms, but never hands over admin rights', async () => {
    await call(signUp, { method: 'POST', body: signUpBody });
    expect((await approve({ linkMember: true })).status).toBe(200);

    expect(user('old')).toBeUndefined();
    const linked = user('new-uid');
    expect(linked).toMatchObject({
      firstName: 'Example',
      club: 'Old Club',
      role: 'user',
      status: 'active',
      linkedFromMemberId: 'old',
    });
    expect(linked).not.toHaveProperty('roles');
    expect(linked).not.toHaveProperty('linkCandidateId');
    expect(mockStore.scores.get('s1')).toEqual({ userId: 'new-uid' });
    expect(mockStore.scores.get('s2')).toEqual({ userId: 'other' });
  });

  it('refuses to link a record that has its own login', async () => {
    await call(signUp, { method: 'POST', body: signUpBody });
    mockAuth.getUser.mockResolvedValue({ uid: 'old' });
    expect((await approve({ linkMember: true })).status).toBe(409);
    expect(user('old')).toEqual(oldMember);
    expect(user('new-uid')?.status).toBe('pending');
  });

  it('refuses when only the request, not an admin, asks for it', async () => {
    await call(signUp, { method: 'POST', body: { ...signUpBody, linkMember: true } });
    (verifyAdminFromToken as jest.Mock).mockResolvedValue({ isAdmin: false, userId: null });
    expect((await approve({ linkMember: true })).status).toBe(403);
    expect(user('old')).toEqual(oldMember);
  });
});

describe('access rules', () => {
  const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

  it('never lets a browser write to storage', () => {
    const writes = read('storage.rules').match(/allow [^:;]*write[^;]*;/g) ?? [];
    expect(writes.length).toBeGreaterThan(0);
    for (const rule of writes) expect(rule).toMatch(/if false;$/);
  });

  it('lets only admins write member records, and trusts only the role field', () => {
    const rules = read('firestore.rules');
    const users = rules.slice(rules.indexOf('match /users/{userId} {'), rules.indexOf('// SCORES'));
    expect(users).not.toMatch(/allow update/);
    expect(users).toMatch(/allow read, write: if isAdmin\(\);/);
    expect(rules).not.toMatch(/roles\.admin/);
  });
});
