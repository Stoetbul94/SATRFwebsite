import Link from 'next/link';
import { RULES_INDEX_META } from '@/data/rulesIndexMeta';
import { EQUIPMENT, MATCHES, type RuleSource } from '@/data/rulesQuickAnswers';
import { ruleViewerHref } from '@/lib/rulesDownloads';

function SourceLink({ rule, page }: RuleSource) {
  return (
    <Link
      href={ruleViewerHref({ pdfUrl: RULES_INDEX_META.currentRulebook.localPath, page, ruleNumber: rule })}
      className="inline-block py-1 text-sm font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy"
    >
      Rule {rule}, page {page}
    </Link>
  );
}

export default function RuleQuickAnswers() {
  return (
    <>
      <section aria-labelledby="match-heading" className="mt-10">
        <h2 id="match-heading" className="font-heading text-2xl font-bold text-satrf-navy">
          How a match works
        </h2>
        <p className="mt-2 text-satrf-grayBlue">
          Qualification on electronic targets. On paper targets the match time is longer.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {MATCHES.map(({ name, facts, source }) => (
            <div key={name} className="rounded-lg border-t-4 border-satrf-gold bg-white p-5 shadow-sm sm:p-6">
              <h3 className="font-heading text-xl font-bold text-satrf-green">{name}</h3>
              <dl className="mt-3 divide-y divide-[#E3E8E5]">
                {Object.entries(facts).map(([label, value]) => (
                  <div key={label} className="py-3 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
                    <dt className="text-satrf-grayBlue">{label}</dt>
                    <dd className="m-0 font-semibold text-satrf-navy">{value}</dd>
                  </div>
                ))}
              </dl>
              <SourceLink {...source} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="equipment-heading" className="mt-12">
        <h2 id="equipment-heading" className="font-heading text-2xl font-bold text-satrf-navy">
          Equipment and protests at 50 m
        </h2>
        <dl className="mt-5 divide-y divide-[#E3E8E5] rounded-lg bg-white px-5 shadow-sm sm:px-6">
          {EQUIPMENT.map(({ item, answer, ...source }) => (
            <div key={item} className="py-4 md:grid md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-6">
              <dt className="font-bold text-satrf-navy">{item}</dt>
              <dd className="m-0 text-satrf-darkGray">{answer}</dd>
              <dd className="m-0">
                <SourceLink {...source} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-satrf-grayBlue">
          These are short versions for shooters. The rule book decides, and the invitation to a match can
          have its own rules.
        </p>
      </section>
    </>
  );
}
