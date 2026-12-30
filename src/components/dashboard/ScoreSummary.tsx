import { formatMatchDate } from '@/components/dashboard/MatchList';
import { describeLatest, recentAverage, type MatchRow } from '@/lib/matchHistory';

export interface NationalRank {
  rank: number;
  total: number;
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      <p className="text-sm text-gray-600 mt-1">{note}</p>
    </div>
  );
}

export default function ScoreSummary({ rows, rank }: { rows: MatchRow[]; rank: NationalRank | null }) {
  const latest = rows[0];
  if (!latest) return null;
  const best = rows.find((r) => r.isPersonalBest) ?? latest;
  const average = recentAverage(rows);

  return (
    <>
      <section className="bg-satrf-navy text-white rounded-lg p-5 md:p-6 mb-4" aria-label="Latest match">
        <p className="text-sm text-gray-200">
          Latest match: {latest.score.eventName}, {formatMatchDate(latest.score.date)}
        </p>
        <p className="text-4xl md:text-5xl font-bold my-2">
          {latest.display}{' '}
          <span className="text-lg font-normal text-gray-200">{latest.unit}</span>
        </p>
        <p>{describeLatest(latest)}</p>
      </section>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <Tile label="Personal best" value={best.display} note={best.score.eventName} />
        {average && (
          <Tile
            label="Recent average"
            value={average.value.toFixed(1)}
            note={average.matches === 1 ? 'From 1 match' : `Your last ${average.matches} matches`}
          />
        )}
        <Tile
          label="National ranking"
          value={rank ? `${rank.rank} of ${rank.total}` : 'Not ranked'}
          note={rank ? 'By average score' : 'Needs an official score'}
        />
      </div>
    </>
  );
}
