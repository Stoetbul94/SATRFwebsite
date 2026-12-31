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

      <section className="bg-satrf-navy text-white" aria-labelledby="join-heading">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <h2 id="join-heading" className="font-heading text-3xl font-bold sm:text-4xl">
              Take your place on the line
            </h2>
            <p className="mt-3 text-lg text-white/85">
              Create an account to enter matches and follow your scores.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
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
