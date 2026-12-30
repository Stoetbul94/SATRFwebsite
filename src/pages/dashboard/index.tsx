import { useCallback, useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth, useProtectedRoute } from '../../contexts/AuthContext';
import Layout from '@/components/layout/Layout';
import DisciplineTabs from '@/components/dashboard/DisciplineTabs';
import MatchList from '@/components/dashboard/MatchList';
import PerformanceLineChart, {
  buildPointLookup,
  chartPointsToLineData,
} from '@/components/dashboard/PerformanceLineChart';
import ScoreSummary, { type NationalRank } from '@/components/dashboard/ScoreSummary';
import { buildAthleteAnalytics, scoreToChartPoint } from '@/lib/athleteAnalytics';
import { auth } from '@/lib/firebase';
import { buildMatchHistory, finalsWithoutQualification } from '@/lib/matchHistory';
import { shouldRedirectAdminFromDashboard } from '@/lib/userAthlete';
import type { Discipline, Score } from '@/types/scores';

export default function Dashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [scores, setScores] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState('');
  const [year, setYear] = useState('all');
  const [rank, setRank] = useState<NationalRank | null>(null);

  useProtectedRoute();

  useEffect(() => {
    if (!authLoading && isAuthenticated && user && shouldRedirectAdminFromDashboard(user)) {
      router.replace('/admin/dashboard');
    }
  }, [user, isAuthenticated, authLoading, router]);

  const userId = user?.id;

  const loadScores = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/scores/my-scores', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!response.ok) throw new Error('Failed to load scores');
      setScores((await response.json()).data ?? []);
    } catch (error) {
      console.error('Error loading scores:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && userId) void loadScores();
    else setLoading(false);
  }, [authLoading, isAuthenticated, userId, loadScores]);

  const disciplines = useMemo(() => buildAthleteAnalytics(scores).disciplines, [scores]);
  const active = (disciplines.find((d) => d.discipline === selected) ?? disciplines[0])?.discipline as
    | Discipline
    | undefined;

  useEffect(() => {
    if (!active || !userId) return undefined;
    let current = true;
    setRank(null);
    fetch(`/api/leaderboard/overall?discipline=${active}`)
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then(({ data = [] }: { data?: { userId: string | null; rank: number }[] }) => {
        const mine = data.find((row) => row.userId === userId);
        if (current && mine) setRank({ rank: mine.rank, total: data.length });
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [active, userId]);

  const allRows = useMemo(() => (active ? buildMatchHistory(scores, active) : []), [scores, active]);
  const orphanFinals = useMemo(
    () => (active ? finalsWithoutQualification(scores, active) : []),
    [scores, active]
  );

  const years = Array.from(
    new Set([...allRows.map((r) => r.score), ...orphanFinals].map((s) => (s.date || '').slice(0, 4)))
  ).filter(Boolean);
  const activeYear = years.includes(year) ? year : 'all';
  const inYear = (score: Score) => activeYear === 'all' || (score.date || '').startsWith(activeYear);
  const rows = allRows.filter((r) => inYear(r.score));

  const unit = allRows[0]?.unit;
  const chartPoints = rows
    .filter((r) => r.unit === unit)
    .map((r) => scoreToChartPoint(r.score))
    .reverse();
  const best = allRows.find((r) => r.isPersonalBest);

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8 px-4" aria-busy="true" aria-label="Loading your scores">
          <div className="max-w-4xl mx-auto animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3" />
            <div className="h-36 bg-gray-200 rounded" />
            <div className="h-64 bg-gray-200 rounded" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated || !user) return null;

  return (
    <Layout>
      <Head>
        <title>Your scores - SATRF</title>
        <meta name="description" content="Your SATRF match scores, personal best and national ranking." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Your scores</h1>
          <p className="text-gray-600 mb-6">
            {user.firstName} {user.lastName}
            {user.club ? `, ${user.club}` : ''}
          </p>

          {failed ? (
            <div role="alert" className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <p className="text-gray-900 mb-3">Your scores could not be loaded.</p>
              <button
                type="button"
                onClick={() => void loadScores()}
                className="rounded bg-satrf-navy text-white px-4 py-2 font-medium"
              >
                Try again
              </button>
            </div>
          ) : !active ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <p className="font-medium text-gray-900 mb-1">You have no scores yet.</p>
              <p className="text-gray-600">
                Your scores appear here after SATRF officials record them for an event. If you have
                already competed,{' '}
                <Link href="/contact" className="font-medium text-satrf-navy underline">
                  ask SATRF to link your scores
                </Link>
                .
              </p>
            </div>
          ) : (
            <>
              {disciplines.length > 1 && (
                <DisciplineTabs disciplines={disciplines} active={active} onChange={setSelected} />
              )}
              <ScoreSummary rows={allRows} rank={rank} />

              {years.length > 1 && (
                <label className="flex items-center gap-2 mb-4 text-sm font-medium text-gray-700">
                  Season
                  <select
                    value={activeYear}
                    onChange={(e) => setYear(e.target.value)}
                    className="rounded border border-gray-300 bg-white px-3 py-2"
                  >
                    <option value="all">All seasons</option>
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {chartPoints.length > 1 && (
                <section className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Your progress</h2>
                  <p className="text-sm text-gray-600 mb-3">
                    Each dot is a match. Higher is better, and the gold dot is your personal best.
                  </p>
                  <PerformanceLineChart
                    data={chartPointsToLineData(chartPoints)}
                    lines={[{ dataKey: 'value', name: 'Score', color: '#1a365d' }]}
                    pointLookup={buildPointLookup(chartPoints)}
                    highlightValues={best ? [best.value] : []}
                    height={240}
                  />
                </section>
              )}

              <MatchList rows={rows} orphanFinals={orphanFinals.filter(inYear)} />
            </>
          )}

          <nav aria-label="Related pages" className="flex flex-wrap gap-x-6 gap-y-3 font-medium text-satrf-navy">
            <Link href="/scores" className="underline">
              Season rankings
            </Link>
            <Link href="/events" className="underline">
              Events
            </Link>
            <Link href="/profile" className="underline">
              Edit your profile
            </Link>
          </nav>
        </div>
      </div>
    </Layout>
  );
}
