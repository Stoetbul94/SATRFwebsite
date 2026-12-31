import Link from 'next/link';
import type { HomeEvent } from '@/lib/homeContent';

function DateBlock({ event }: { event: HomeEvent }) {
  return (
    <div className="w-16 shrink-0 text-center" aria-hidden>
      <span className="block font-heading text-4xl font-bold leading-none text-satrf-green">
        {event.day}
      </span>
      <span className="mt-1 block text-sm font-semibold text-satrf-grayBlue">{event.month}</span>
    </div>
  );
}

function MatchDetails({ event }: { event: HomeEvent }) {
  return (
    <p className="mt-1 text-satrf-grayBlue">
      <span className="sr-only">{event.dateLabel}. </span>
      {[event.location, event.disciplines.join(', '), event.fee && `Entry ${event.fee}`]
        .filter(Boolean)
        .join(' · ')}
    </p>
  );
}

export default function HomeMatches({ upcoming }: { upcoming: HomeEvent[] }) {
  const [next, ...later] = upcoming;

  return (
    <section
      className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:-mt-20 lg:px-8"
      aria-labelledby="next-match-heading"
    >
      <div className="-mt-6 rounded-lg border-t-4 border-satrf-gold bg-white p-6 shadow-xl sm:p-8 lg:mt-0">
        <h2 id="next-match-heading" className="font-heading text-xl font-bold text-satrf-navy">
          Next match
        </h2>

        {next ? (
          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-center">
            <div className="flex flex-1 gap-5">
              <DateBlock event={next} />
              <div>
                <h3 className="font-heading text-2xl font-bold text-satrf-navy">{next.title}</h3>
                <MatchDetails event={next} />
              </div>
            </div>
            <Link
              href={next.canEnter ? `/events/${next.id}#entries` : `/events/${next.id}`}
              className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-satrf-green px-7 font-semibold text-white transition-colors hover:bg-satrf-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-satrf-gold focus-visible:ring-offset-2"
            >
              {next.canEnter ? 'Enter this match' : 'View match details'}
            </Link>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <p className="max-w-2xl text-lg text-satrf-grayBlue">
              No match dates are open right now. New dates appear here as soon as they are
              published.
            </p>
            <Link
              href="/events"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-md border-2 border-satrf-green px-7 font-semibold text-satrf-green transition-colors hover:bg-satrf-green hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-satrf-gold focus-visible:ring-offset-2"
            >
              See past matches
            </Link>
          </div>
        )}

        {later.length > 0 && (
          <ul className="mt-7 divide-y divide-gray-200 border-t border-gray-200">
            {later.map((event) => (
              <li key={event.id}>
                <Link
                  href={`/events/${event.id}`}
                  className="group flex flex-col gap-x-6 py-4 sm:flex-row sm:items-baseline"
                >
                  <span className="w-44 shrink-0 font-semibold text-satrf-green">
                    {event.dateLabel}
                  </span>
                  <span className="flex-1 font-semibold text-satrf-navy group-hover:underline">
                    {event.title}
                  </span>
                  <span className="text-satrf-grayBlue">{event.statusLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
