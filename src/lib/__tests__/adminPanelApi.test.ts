import type { NextApiHandler, NextApiRequest, NextApiResponse } from 'next';
import audit from '@/pages/api/admin/audit';
import home from '@/pages/api/admin/home';
import stats from '@/pages/api/admin/stats';
import eventEmails from '@/pages/api/event-emails';
import register from '@/pages/api/events/[id]/register';
import events from '@/pages/api/admin/events';
import scores from '@/pages/api/admin/scores';
import scoreById from '@/pages/api/admin/scores/[id]';
import scoreImport from '@/pages/api/admin/scores/import';
import users from '@/pages/api/admin/users';
import linkHistory from '@/pages/api/admin/users/[id]/link-history';
import userRole from '@/pages/api/admin/users/[id]/role';
import userStatus from '@/pages/api/admin/users/[id]/status';

type Doc = Record<string, any>;
const store: Record<string, Record<string, Doc>> = {};
let nextId = 0;
let failCommit = false;

/** A very small copy of Firestore: only what these routes use. */
function fakeDb() {
  const snap = (name: string, id: string) => ({
    id,
    exists: Boolean(store[name]?.[id]),
    data: () => store[name]?.[id],
    ref: ref(name, id),
  });
  const ref = (name: string, id: string): any => ({
    id,
    name,
    get: async () => snap(name, id),
    update: async (data: Doc) => void Object.assign(store[name][id], data),
    set: async (data: Doc) => void ((store[name] ??= {})[id] = data),
    delete: async () => void delete store[name][id],
  });
  const query = (name: string, tests: ((d: Doc) => boolean)[], order?: string, max = 1e9): any => ({
    where: (field: string, _op: string, value: unknown) =>
      query(name, [...tests, (d) => d[field] === value], order, max),
    orderBy: (field: string) => query(name, tests, field, max),
    limit: (n: number) => query(name, tests, order, n),
    count: () => ({
      get: async () => ({ data: () => ({ count: Object.values(store[name] ?? {}).filter((d) => tests.every((t) => t(d))).length }) }),
    }),
    get: async () => {
      if (order && tests.length) throw new Error('The query requires an index');
      const ids = Object.keys(store[name] ?? {}).filter((id) => tests.every((t) => t(store[name][id])));
      if (order) ids.sort((a, b) => String(store[name][b][order]).localeCompare(String(store[name][a][order])));
      const docs = ids.slice(0, max).map((id) => snap(name, id));
      return { docs, size: docs.length, empty: docs.length === 0 };
    },
  });
  return {
    collection: (name: string) => ({
      ...query(name, []),
      doc: (id = `new${++nextId}`) => ref(name, id),
      add: async (data: Doc) => {
        const id = `new${++nextId}`;
        (store[name] ??= {})[id] = data;
        return ref(name, id);
      },
    }),
    getAll: async (...refs: any[]) => refs.map((r) => snap(r.name, r.id)),
    batch: () => {
      const work: (() => Promise<void>)[] = [];
      return {
        set: (r: any, data: Doc) => work.push(() => r.set(data)),
        update: (r: any, data: Doc) => work.push(() => r.update(data)),
        commit: async () => {
          if (failCommit) throw new Error('commit failed');
          for (const step of work) await step();
        },
      };
    },
  };
}

const mockUpload = jest.fn();
jest.mock('@/lib/toolbox/rateLimit', () => ({
  checkToolboxRateLimit: async () => ({ allowed: true }),
  getClientIp: () => 'test',
}));
jest.mock('@/lib/eventImageUpload', () => ({ uploadEventCoverImage: (...a: unknown[]) => mockUpload(...a) }));
jest.mock('@/lib/firebaseAdmin', () => ({
  getAdminDb: () => fakeDb(),
  getAdminAuth: () => ({
    // The test token is simply the user id.
    verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@example.test` }),
    updateUser: async () => undefined,
  }),
}));
jest.mock('firebase-admin/app', () => ({ getApps: () => [{}] }));
jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => fakeDb(),
  Timestamp: { now: () => 'now', fromDate: (d: Date) => d },
}));

async function call(
  handler: NextApiHandler,
  who: string,
  method: string,
  { body, query = {} }: { body?: unknown; query?: Record<string, string> } = {}
) {
  let status = 0;
  let json: any;
  const res = {
    status: (code: number) => ((status = code), res),
    json: (data: unknown) => ((json = data), res),
    send: (data: unknown) => ((json = data), res),
    setHeader: () => res,
  } as unknown as NextApiResponse;
  await handler({ method, body, query, headers: { authorization: `Bearer ${who}` } } as unknown as NextApiRequest, res);
  return { status, json };
}

const finalScore = (shooterName: string, decimal: number) => ({
  eventId: 'e1',
  eventName: 'Example Match',
  date: '2026-06-01',
  shooterName,
  club: 'Example Club',
  category: 'open',
  discipline: 'prone_50m',
  stage: 'prone_final',
  status: 'provisional',
  positions: [
    { position: 'prone', series: [1, 2, 3, 4, 5, 6].map((n) => ({ seriesNumber: n, decimal, integer: 95 })) },
  ],
});
const actions = () => Object.values(store.adminActions ?? {}).map((a) => a.action);

beforeEach(() => {
  for (const key of Object.keys(store)) delete store[key];
  failCommit = false;
  mockUpload.mockReset();
  store.users = {
    admin: { role: 'admin', status: 'active', firstName: 'Example', lastName: 'Admin', email: 'admin@example.test' },
    scorer: { role: 'event_scorer', status: 'active' },
    oldScorer: { role: 'event_scorer', status: 'suspended', isActive: false },
    member: { role: 'user', status: 'active', firstName: 'A', lastName: 'B', email: 'b@example.test', phone: '1' },
  };
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('an admin cannot lock themselves out', () => {
  it('refuses to suspend, reject or demote yourself', async () => {
    const self = { query: { id: 'admin' } };
    for (const status of ['suspended', 'rejected', 'pending']) {
      expect((await call(userStatus, 'admin', 'PUT', { ...self, body: { status } })).status).toBe(400);
    }
    expect((await call(userRole, 'admin', 'PUT', { ...self, body: { role: 'user' } })).status).toBe(400);
    expect(store.users.admin).toMatchObject({ role: 'admin', status: 'active' });
  });

  it('still suspends someone else', async () => {
    const result = await call(userStatus, 'admin', 'PUT', { query: { id: 'member' }, body: { status: 'suspended' } });
    expect(result.status).toBe(200);
    expect(store.users.member.status).toBe('suspended');
  });
});

describe('what an event scorer may do', () => {
  it('opens the score list and saves scores', async () => {
    expect((await call(scores, 'scorer', 'GET')).status).toBe(200);
    const saved = await call(scores, 'scorer', 'POST', { body: { scores: [finalScore('One', 101)] } });
    expect(saved.status).toBe(201);
  });

  it('sees names but no contact details', async () => {
    const { json } = await call(users, 'scorer', 'GET');
    expect(json.users).toHaveLength(4);
    expect(JSON.stringify(json)).not.toMatch(/example\.test|phone/);
    expect(JSON.stringify((await call(users, 'admin', 'GET')).json)).toMatch(/b@example\.test/);
  });

  it('cannot delete scores, change events or change members', async () => {
    store.scores = { s1: { shooterName: 'One' } };
    expect((await call(scoreById, 'scorer', 'DELETE', { query: { id: 's1' } })).status).toBe(403);
    expect(store.scores.s1.deleted).toBeUndefined();
    expect((await call(events, 'scorer', 'POST', { body: {} })).status).toBe(403);
    expect((await call(userRole, 'scorer', 'PUT', { query: { id: 'scorer' }, body: { role: 'admin' } })).status).toBe(403);
    expect((await call(audit, 'scorer', 'GET')).status).toBe(403);
  });

  it('keeps out suspended scorers and ordinary members', async () => {
    for (const who of ['oldScorer', 'member']) {
      expect((await call(scores, who, 'GET')).status).toBe(403);
      expect((await call(users, who, 'GET')).status).toBe(403);
      expect((await call(scoreImport, who, 'POST', { body: { scores: [finalScore('One', 101)] } })).status).toBe(403);
    }
  });
});

describe('saving scores', () => {
  const official = (name: string, decimal: number) => ({ ...finalScore(name, decimal), status: 'official' });
  const live = () => Object.values(store.scores).filter((s) => !s.deleted);
  const byName = () => Object.fromEntries(live().map((s) => [s.shooterName, s.finalRank]));

  it('gives the right places when shooters are saved one at a time, and logs it', async () => {
    for (const [name, decimal] of [['One', 100], ['Two', 102], ['Three', 101]] as const) {
      const saved = await call(scores, 'admin', 'POST', { body: { scores: [official(name, decimal)] } });
      expect(saved.status).toBe(201);
    }
    expect(byName()).toEqual({ Two: 1, Three: 2, One: 3 });
    expect(actions()).toEqual(['create_score', 'create_score', 'create_score']);
  });

  it('moves everyone up after a delete', async () => {
    await call(scoreImport, 'admin', 'POST', {
      body: { scores: [official('One', 100), official('Two', 102), official('Three', 101)] },
    });
    const id = Object.keys(store.scores).find((key) => store.scores[key].shooterName === 'Two')!;
    expect((await call(scoreById, 'admin', 'DELETE', { query: { id } })).status).toBe(200);
    expect(byName()).toEqual({ Three: 1, One: 2 });
    expect(actions()).toEqual(['import_scores', 'delete_score']);
  });

  it('replaces the older score, and keeps it when saving fails', async () => {
    await call(scores, 'admin', 'POST', { body: { scores: [official('One', 100)] } });
    failCommit = true;
    expect((await call(scores, 'admin', 'POST', { body: { scores: [official('One', 101)] } })).status).toBe(500);
    expect(live()).toHaveLength(1);

    failCommit = false;
    const again = await call(scores, 'admin', 'POST', { body: { scores: [official('One', 101)] } });
    expect(again.json.replaced).toBe(1);
    expect(live()).toHaveLength(1);
    expect(live()[0].decimalTotal).toBe(606);
  });
});

describe('Audit Log', () => {
  it('filters by action without a special database index', async () => {
    store.adminActions = {
      a: { adminId: 'admin', action: 'create_event', timestamp: '2026-01-01' },
      b: { adminId: 'gone', action: 'delete_score', timestamp: '2026-01-02' },
      c: { adminId: 'admin', action: 'create_event', timestamp: '2026-01-03' },
    };
    const { status, json } = await call(audit, 'admin', 'GET', { query: { action: 'create_event' } });
    expect(status).toBe(200);
    expect(json.actions.map((a: Doc) => a.id)).toEqual(['c', 'a']);
    expect(json.actions[0].adminEmail).toBe('admin@example.test');
    expect((await call(audit, 'admin', 'GET', { query: { action: 'all' } })).json.actions).toHaveLength(3);
  });
});

describe('start page and history', () => {
  beforeEach(() => {
    store.users.new = { firstName: 'New', lastName: 'Person', status: 'pending', createdAt: '2026-01-01T10:00:00.000Z' };
    store.contactMessages = {
      m1: { subject: 'Question', status: 'new', createdAt: '2026-01-02T10:00:00.000Z' },
      m2: { subject: 'Old', status: 'handled', createdAt: '2026-01-01T10:00:00.000Z' },
    };
    store.events = {
      past: { title: 'Past Match', date: '2026-01-10T00:00:00.000Z', status: 'open' },
      next: { title: 'Next Match', date: '2999-01-10T00:00:00.000Z', status: 'open', currentParticipants: 3 },
    };
    store.scores = { gone: { eventId: 'past', deleted: true } };
    store.adminActions = {
      a: { adminId: 'admin', action: 'change_user_role', targetId: 'new', details: { role: 'event_scorer' }, timestamp: '2026-01-02' },
      b: { adminId: 'gone', action: 'update_event', targetId: 'past', details: { price: 5 }, timestamp: '2026-01-01' },
    };
  });

  it('shows what needs doing, the next event and the latest changes', async () => {
    const { status, json } = await call(home, 'admin', 'GET');
    expect(status).toBe(200);
    expect(json.tasks.map((t: Doc) => t.id)).toEqual(['members', 'messages', 'scores-past']);
    expect(json.nextEvent).toMatchObject({ id: 'next', entries: 3 });
    expect(json.totals.scores).toBe(0);
    expect(json.recent.map((r: Doc) => r.about)).toEqual(['New Person, now event scorer', 'Past Match']);
  });

  it('counts for the menu', async () => {
    expect((await call(stats, 'admin', 'GET')).json).toEqual({ pendingMembers: 1, newMessages: 1 });
  });

  it('is for admins only', async () => {
    expect((await call(home, 'scorer', 'GET')).status).toBe(403);
    expect((await call(stats, 'scorer', 'GET')).status).toBe(403);
  });
});

describe('emails', () => {
  const eventBody = {
    title: 'Example <Match>',
    date: '2999-06-01',
    location: 'Example Range',
    disciplines: ['prone_50m'],
    price: 0,
    status: 'open',
    imageBase64: 'abc',
    tellMembers: true,
  };
  const realFetch = global.fetch;
  const mockFetch = jest.fn();
  const mails = () => mockFetch.mock.calls.flatMap(([, init]) => JSON.parse(init.body));

  beforeEach(() => {
    // The test browser does not have this yet.
    AbortSignal.timeout ??= () => new AbortController().signal;
    process.env.RESEND_API_KEY = 'test';
    global.fetch = mockFetch as unknown as typeof fetch;
    mockFetch.mockReset().mockResolvedValue({ ok: true, status: 200 });
    mockUpload.mockResolvedValue('https://example.test/photo.jpg');
    store.registrations = {};
    store.notifications = {};
    store.users = {
      admin: { ...store.users.admin },
      a: { status: 'active', email: 'a@example.test', firstName: 'Ann' },
      off: { status: 'active', email: 'off@example.test', eventEmails: false },
      wait: { status: 'pending', email: 'wait@example.test', firstName: 'Wim' },
    };
    delete store.users.admin.status;
  });
  afterEach(() => {
    delete process.env.RESEND_API_KEY;
    global.fetch = realFetch;
  });

  it('tells active members about a new event, but not those who opted out', async () => {
    const { status, json } = await call(events, 'admin', 'POST', { body: eventBody });
    expect(status).toBe(201);
    expect(json.news).toEqual({ told: true, emailed: 1 });
    expect(mails().map((m: Doc) => m.to)).toEqual([['a@example.test']]);
    expect(mails()[0].html).toContain('Example &#60;Match&#62;');
    expect(Object.values(store.notifications)).toHaveLength(1);
  });

  it('stays quiet without the tick, for a past event and for a closed event', async () => {
    for (const change of [{ tellMembers: false }, { date: '2020-01-01' }, { status: 'closed' }]) {
      const { status, json } = await call(events, 'admin', 'POST', { body: { ...eventBody, ...change } });
      expect([status, json.news.told]).toEqual([201, false]);
    }
    expect(mockFetch).not.toHaveBeenCalled();
    expect(store.notifications).toEqual({});
  });

  it('keeps the event when the email service fails', async () => {
    mockFetch.mockRejectedValue(new Error('down'));
    const { status, json } = await call(events, 'admin', 'POST', { body: eventBody });
    expect([status, json.news]).toEqual([201, { told: true, emailed: 0 }]);
  });

  it('sends nothing without a key', async () => {
    delete process.env.RESEND_API_KEY;
    expect((await call(events, 'admin', 'POST', { body: eventBody })).json.news).toEqual({ told: true, emailed: 0 });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('emails a member once, on approval', async () => {
    const approve = () => call(userStatus, 'admin', 'PUT', { query: { id: 'wait' }, body: { status: 'active' } });
    expect((await approve()).json.emailed).toBe(true);
    expect(mails()[0]).toMatchObject({ to: ['wait@example.test'], subject: 'Your SATRF account is approved' });
    expect((await approve()).json.emailed).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('confirms an entry without repeating what the visitor typed', async () => {
    store.events = {
      e1: { title: 'Example Match', date: '2999-06-01T00:00:00.000Z', status: 'open', price: 100, eftInstructions: 'Bank 123' },
    };
    const body = { name: 'Buy at evil.test', email: 'New@example.test', club: 'Example Club', discipline: 'prone_50m' };
    const { status } = await call(register, 'x', 'POST', { query: { id: 'e1' }, body });
    expect(status).toBe(201);
    expect(mails()).toHaveLength(1);
    expect(mails()[0].html).toContain('Bank 123');
    expect(mails()[0].html + mails()[0].text).not.toContain('evil');
  });

  it('stops event emails only with the right code and only on a click', async () => {
    const code = 'c'.repeat(48);
    store.users.a.emailCode = code;
    const visit = (method: string, sent: string, body?: unknown) =>
      call(eventEmails, 'x', method, { query: { member: 'a', code: sent }, body });
    expect((await visit('POST', 'd'.repeat(48))).status).toBe(400);
    expect((await visit('GET', code)).status).toBe(200);
    expect(store.users.a.eventEmails).toBeUndefined();
    await visit('POST', code, { 'List-Unsubscribe': 'One-Click' });
    expect(store.users.a.eventEmails).toBe(false);
    await visit('POST', code, { emails: 'on' });
    expect(store.users.a.eventEmails).toBe(true);
  });
});

describe('creating an event', () => {
  const body = {
    title: 'Example Match',
    date: '2026-06-01',
    location: 'Example Range',
    disciplines: ['prone_50m'],
    price: 0,
    status: 'open',
    imageBase64: 'abc',
    contentType: 'image/jpeg',
  };

  it('leaves no half-made event behind when the photo fails', async () => {
    mockUpload.mockRejectedValue(new Error('storage down'));
    const result = await call(events, 'admin', 'POST', { body });
    expect(result.status).toBe(502);
    expect(Object.keys(store.events)).toHaveLength(0);
  });

  it('creates it when the photo is saved', async () => {
    mockUpload.mockResolvedValue('https://example.test/photo.jpg');
    expect((await call(events, 'admin', 'POST', { body })).status).toBe(201);
    expect(Object.keys(store.events)).toHaveLength(1);
  });
});

describe('linking earlier results to a member', () => {
  const link = (method: string, body?: unknown) =>
    call(linkHistory, 'admin', method, { query: { id: 'member' }, body });

  beforeEach(() => {
    Object.assign(store.users.member, { firstName: 'Jane', lastName: 'Smith', club: 'Example Club' });
    store.scores = {
      same: { shooterName: 'jane smith', userId: null, date: '2026-06-01', club: 'Other Club' },
      close: { shooterName: 'J Smith', userId: null, date: '2026-05-01' },
      other: { shooterName: 'Peter Smith', userId: null, date: '2026-04-01' },
      taken: { shooterName: 'Jane Smith', userId: 'scorer', date: '2026-03-01' },
      deleted: { shooterName: 'Jane Smith', userId: null, deleted: true, date: '2026-02-01' },
    };
  });
  const linked = () => Object.keys(store.scores).filter((id) => store.scores[id].userId === 'member');

  it('shows the same and similar names only', async () => {
    const { json } = await link('GET');
    expect(json.scores.map((s: Doc) => [s.id, s.match])).toEqual([['same', 'same'], ['close', 'similar']]);
    expect(json.scores[0].clubMismatch).toBe(true);
  });

  it('links only what the admin chose, and never a result of someone else', async () => {
    expect((await link('POST', { scoreIds: ['close', 'other', 'taken'] })).json.scoresLinked).toBe(1);
    expect(linked()).toEqual(['close']);
    expect(store.scores.taken.userId).toBe('scorer');
    expect(actions()).toEqual(['link_member_history']);
  });

  it('links nothing when nothing is chosen, and leaves similar names out without a choice', async () => {
    await link('POST', { scoreIds: [] });
    expect(linked()).toEqual([]);
    await link('POST');
    expect(linked()).toEqual(['same']);
  });

  it('is for admins only and refuses a wrong list', async () => {
    expect((await link('POST', { scoreIds: 'same' })).status).toBe(400);
    expect((await call(linkHistory, 'scorer', 'GET', { query: { id: 'member' } })).status).toBe(403);
  });
});
