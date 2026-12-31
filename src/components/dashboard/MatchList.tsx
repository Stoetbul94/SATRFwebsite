import Link from 'next/link';
import { FiChevronDown } from 'react-icons/fi';
import { describeFinal, type MatchRow } from '@/lib/matchHistory';
import { formatSeriesScoreDisplay, qualScoreVariant } from '@/lib/rankingsDisplay';
import type { PositionBlock, Score } from '@/types/scores';

const POSITION_LABELS: Record<PositionBlock['position'], string> = {
  kneeling: 'Kneeling',
  prone: 'Prone',
  standing: 'Standing',
  fclass: 'F-Class',
};

export function formatMatchDate(date: string): string {
  const parsed = new Date(date);
  if (!date || Number.isNaN(parsed.getTime())) return 'Date not recorded';
  return parsed.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ChangeLabel({ change, isFirst }: Pick<MatchRow, 'change' | 'isFirst'>) {
  if (change === null) return isFirst ? <span className="text-gray-600">First match</span> : null;
  if (change === 0) return <span className="text-gray-600">No change</span>;
  const up = change > 0;
  return (
    <span className={up ? 'text-green-700' : 'text-red-700'}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span> {up ? 'Up' : 'Down'} {Math.abs(change)}
    </span>
  );
}

function positionTotal(block: PositionBlock, score: Score): string {
  const rings =
    block.integerTotal || (block.series ?? []).reduce((sum, s) => sum + (s.integer || 0), 0);
  if (qualScoreVariant(score.discipline, score.stage) === 'ringPrimary' && rings > 0) {
    return String(rings);
  }
  return block.decimalTotal > 0 ? block.decimalTotal.toFixed(1) : '—';
}

function MatchDetail({ row }: { row: MatchRow }) {
  const { score } = row;
  const positions = score.positions ?? [];
  const hasDetail = positions.some((p) => p.series?.length || p.integerTotal || p.decimalTotal);

  return (
    <div className="px-4 pb-4 space-y-3 text-sm">
      {!hasDetail && <p className="text-gray-600">Only the total was recorded for this match.</p>}
      {hasDetail &&
        positions.map((block) => (
          <div key={block.position}>
            {positions.length > 1 && (
              <p className="font-medium text-gray-900 mb-1">
                {POSITION_LABELS[block.position]}: {positionTotal(block, score)}
              </p>
            )}
            {block.series?.length > 0 && (
              <ul className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {block.series.map((s) => (
                  <li key={s.seriesNumber} className="rounded bg-gray-50 px-2 py-1.5 text-center">
                    <span className="block text-xs text-gray-600">Series {s.seriesNumber}</span>
                    <span className="font-medium text-gray-900">
                      {formatSeriesScoreDisplay(s, score.discipline, score.stage)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      <p className="text-gray-600">
        {row.secondary &&
          (row.unit === 'rings'
            ? `Decimal score: ${row.secondary}. `
            : `Whole-ring score: ${row.secondary}. `)}
        {score.innerTens > 0 && `Inner tens: ${score.innerTens}.`}
      </p>
      {score.eventId && (
        <Link href={`/events/${score.eventId}`} className="inline-block font-medium text-satrf-navy underline">
          View event
        </Link>
      )}
    </div>
  );
}

export default function MatchList({ rows, orphanFinals }: { rows: MatchRow[]; orphanFinals: Score[] }) {
  return (
    <section className="bg-white rounded-lg border border-gray-200 mb-6" aria-labelledby="matches-heading">
      <div className="p-4 border-b border-gray-200">
        <h2 id="matches-heading" className="text-lg font-semibold text-gray-900">
          Your matches
        </h2>
        <p className="text-sm text-gray-600">Newest first. Open a match to see each series.</p>
      </div>
      <ul className="divide-y divide-gray-200">
        {rows.map((row) => (
          <li key={row.score.id}>
            <details className="group">
              <summary className="flex items-center gap-3 p-4 cursor-pointer list-none hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{row.score.eventName}</p>
                  <p className="text-sm text-gray-600">{formatMatchDate(row.score.date)}</p>
                  {(row.isPersonalBest || row.final || row.score.status === 'provisional') && (
                    <p className="mt-1 flex flex-wrap gap-2 text-xs font-medium">
                      {row.isPersonalBest && (
                        <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5">Personal best</span>
                      )}
                      {row.final && (
                        <span className="rounded bg-gray-100 text-gray-800 px-2 py-0.5">
                          {describeFinal(row.final)}
                        </span>
                      )}
                      {row.score.status === 'provisional' && (
                        <span className="rounded bg-gray-100 text-gray-800 px-2 py-0.5">Not yet official</span>
                      )}
                    </p>
                  )}
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="text-xl font-bold text-gray-900">{row.display}</p>
                  <p className="text-sm">
                    <ChangeLabel change={row.change} isFirst={row.isFirst} />
                  </p>
                </div>
                <FiChevronDown
                  aria-hidden="true"
                  className="h-5 w-5 text-gray-500 transition-transform group-open:rotate-180"
                />
              </summary>
              <MatchDetail row={row} />
            </details>
          </li>
        ))}
        {orphanFinals.map((final) => (
          <li key={final.id} className="p-4">
            <p className="font-medium text-gray-900">{final.eventName}</p>
            <p className="text-sm text-gray-600">
              {formatMatchDate(final.date)} · {describeFinal(final)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
