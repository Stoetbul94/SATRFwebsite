import Link from 'next/link';
import TargetChallenge from '@/components/home/TargetChallenge';
import type { HomeContent } from '@/lib/homeContent';

export default function HomeHero({ bestSeries }: Pick<HomeContent, 'bestSeries'>) {
  return (
    <section className="bg-[#06231A] text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-8 lg:pb-32 lg:pt-14">
        <div>
          <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
            The home of competitive target rifle shooting in South&nbsp;Africa
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">
            Find a match, follow the results and learn the sport. SATRF runs 50&nbsp;m prone,
            3-position and F-Class competition.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/events"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-satrf-gold px-7 font-semibold text-satrf-navy transition-colors hover:bg-[#dcb052] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#06231A]"
            >
              See the matches
            </Link>
            <Link
              href="/coaching"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-white/60 px-7 font-semibold text-white transition-colors hover:bg-white hover:text-satrf-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Learn to shoot
            </Link>
          </div>
        </div>
        <TargetChallenge best={bestSeries} />
      </div>
    </section>
  );
}
