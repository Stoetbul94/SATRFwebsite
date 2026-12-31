import Link from 'next/link';
import { RULE_CHANGES } from '@/data/ruleChanges';

/** The titles of the changes this year, each with what applies now on the page behind it. */
export default function LatestRuleChanges() {
  return (
    <section aria-labelledby="changes-heading" className="mt-10 rounded-lg border-t-4 border-satrf-gold bg-white p-5 shadow-sm sm:p-6">
      <h2 id="changes-heading" className="font-heading text-2xl font-bold text-satrf-navy">
        What changed in 2026
      </h2>
      <div className="mt-3 grid gap-5 md:grid-cols-2">
        {RULE_CHANGES.map(({ since, changes }) => (
          <div key={since}>
            <h3 className="font-bold text-satrf-green">Since {since}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-satrf-darkGray">
              {changes.map(({ title }) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Link
        href="/rules/changes"
        className="mt-5 inline-flex min-h-[48px] items-center rounded-md bg-satrf-green px-6 font-semibold text-white hover:bg-satrf-navy"
      >
        See what is different
      </Link>
    </section>
  );
}
