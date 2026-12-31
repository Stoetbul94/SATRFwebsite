import Image from 'next/image';
import Link from 'next/link';

export default function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-[#06231A] text-white">
      <div className="relative h-64 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[56%]">
        <Image
          src="/images/home-prone-rsa.webp"
          alt="A South African shooter in the prone position, with an electronic target monitor alongside"
          fill
          priority
          sizes="(min-width: 1024px) 56vw, 100vw"
          className="object-cover object-[60%_35%]"
        />
        <div
          className="absolute -inset-px bg-gradient-to-t from-[#06231A] via-[#06231A]/10 to-transparent lg:bg-gradient-to-r lg:via-[#06231A]/20"
          aria-hidden
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pb-36 lg:pt-28">
        <div className="max-w-xl">
          <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
            The home of competitive target rifle shooting in South&nbsp;Africa
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-white/85">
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
      </div>
    </section>
  );
}
