import Link from 'next/link';
import type { HomeContent, HomeTable } from '@/lib/homeContent';

function StandingsTable({ table, scoreLabel }: { table: HomeTable; scoreLabel: string }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="border-b-2 border-satrf-green pb-2 text-left font-heading text-lg font-bold text-satrf-navy">
        {table.label}
      </caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Place</th>
          <th scope="col">Shooter</th>
          <th scope="col">{scoreLabel}</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={`${row.rank}-${row.name}`} className="border-b border-gray-200">
            <td className="w-9 py-3 align-top font-heading font-bold text-satrf-grayBlue">
              {row.rank}
            </td>
            <td className="py-3 pr-3">
              <span className="block font-semibold text-satrf-navy">{row.name}</span>
              <span className="block text-sm text-satrf-grayBlue">{row.club}</span>
            </td>
            <td className="py-3 text-right align-top font-heading text-xl font-bold tabular-nums text-satrf-green">
              {row.score}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Tables({ tables, scoreLabel }: { tables: HomeTable[]; scoreLabel: string }) {
  return (
    <div className="mt-8 grid items-start gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
      {tables.map((table) => (
        <StandingsTable key={table.discipline} table={table} scoreLabel={scoreLabel} />
      ))}
    </div>
  );
}

const linkClass =
  'font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy';

export default function HomeStandings({
  latestResults,
  rankings,
}: Pick<HomeContent, 'latestResults' | 'rankings'>) {
  if (!latestResults && rankings.length === 0) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {latestResults && (
        <section className="py-16 lg:py-20" aria-labelledby="latest-results-heading">
          <h2
            id="latest-results-heading"
            className="font-heading text-3xl font-bold text-satrf-navy sm:text-4xl"
          >
            Latest results
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-satrf-grayBlue">
            {latestResults.event.title}, {latestResults.event.dateLabel}. Top qualification scores
            in each discipline.
          </p>
          <Tables tables={latestResults.tables} scoreLabel="Score" />
          <p className="mt-8">
            <Link href={`/events/${latestResults.event.id}`} className={linkClass}>
              See the full results
            </Link>
          </p>
        </section>
      )}

      {rankings.length > 0 && (
        <section
          className="border-t border-gray-300 py-16 lg:py-20"
          aria-labelledby="rankings-heading"
        >
          <h2
            id="rankings-heading"
            className="font-heading text-3xl font-bold text-satrf-navy sm:text-4xl"
          >
            Who is leading
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-satrf-grayBlue">
            Ranked by average qualification score.
          </p>
          <Tables tables={rankings} scoreLabel="Average score" />
          <p className="mt-8">
            <Link href="/scores" className={linkClass}>
              See all rankings
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
