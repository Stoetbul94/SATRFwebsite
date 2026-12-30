import type { NextApiRequest, NextApiResponse } from 'next';
import handler from '@/pages/api/leaderboard/overall';

const mockScores = [
  { shooterName: 'Third', decimalTotal: 590.1 },
  { shooterName: 'First', decimalTotal: 620.4 },
  { shooterName: 'Second', decimalTotal: 605.2 },
].map((score) => ({
  userId: null,
  club: 'Test Club',
  category: 'open',
  discipline: 'prone_50m',
  integerTotal: 0,
  positions: [],
  ...score,
}));

jest.mock('@/lib/firebaseAdmin', () => ({
  getAdminDb: () => ({
    collection: (name: string) => {
      const query = {
        where: () => query,
        get: async () => ({
          docs: name === 'scores' ? mockScores.map((s) => ({ data: () => s })) : [],
        }),
      };
      return query;
    },
  }),
}));

it('returns rankings best first with matching ranks', async () => {
  const res = { status: jest.fn(), json: jest.fn(), setHeader: jest.fn() };
  res.status.mockReturnValue(res);
  await handler(
    { method: 'GET', query: { discipline: 'prone_50m' } } as unknown as NextApiRequest,
    res as unknown as NextApiResponse
  );

  expect(res.status).toHaveBeenCalledWith(200);
  const { data } = res.json.mock.calls[0][0];
  expect(data.map((r: { rank: number; shooterName: string }) => [r.rank, r.shooterName])).toEqual([
    [1, 'First'],
    [2, 'Second'],
    [3, 'Third'],
  ]);
});
