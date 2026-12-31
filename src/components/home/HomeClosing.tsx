import Image from 'next/image';
import Link from 'next/link';

const ORGANISATIONS = [
  { name: 'ISSF', logo: 'ISSF-Logo.jpg' },
  { name: 'SASSCo', logo: 'SASSCO_Logo.jpeg' },
  { name: 'Team SA', logo: 'TeamSa.jpg' },
];

export default function HomeClosing() {
  return (
    <>
      <section className="bg-white" aria-labelledby="partners-heading">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-8 px-4 py-12 sm:px-6 md:flex-row md:justify-between lg:px-8">
          <h2 id="partners-heading" className="font-heading text-xl font-bold text-satrf-navy">
            Our partners
          </h2>
          <ul className="flex flex-wrap items-center justify-center gap-10 sm:gap-16">
            {ORGANISATIONS.map(({ name, logo }) => (
              <li key={name} className="relative h-20 w-24">
                <Image
                  src={`/images/affiliates/${logo}`}
                  alt={name}
                  fill
                  sizes="96px"
                  className="object-contain"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className="relative overflow-hidden bg-[#06231A] text-white"
        aria-labelledby="join-heading"
      >
        <div className="relative h-64 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[56%]">
          <Image
            src="/images/home-prone-rsa.webp"
            alt="A South African shooter in the prone position, with an electronic target monitor alongside"
            fill
            sizes="(min-width: 1024px) 56vw, 100vw"
            className="object-cover object-[60%_35%]"
          />
          <div
            className="absolute -inset-px bg-gradient-to-t from-[#06231A] via-[#06231A]/10 to-transparent lg:bg-gradient-to-r lg:via-[#06231A]/20"
            aria-hidden
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-xl">
            <h2 id="join-heading" className="font-heading text-3xl font-bold sm:text-4xl">
              Take your place on the line
            </h2>
            <p className="mt-3 text-lg text-white/85">
              Create an account to enter matches and follow your scores.
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-satrf-gold px-7 font-semibold text-satrf-navy transition-colors hover:bg-[#dcb052] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Create an account
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-white/60 px-7 font-semibold transition-colors hover:bg-white hover:text-satrf-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
