import Head from 'next/head';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PublicPageShell from '@/components/layout/PublicPageShell';
import RuleSourceLink from '@/components/rules/RuleSourceLink';
import { RULE_CHANGES } from '@/data/ruleChanges';
import { absoluteUrl } from '@/lib/siteUrl';

const TITLE = 'ISSF rule changes in 2026';
const DESCRIPTION =
  'What changed for 50 m rifle shooters in the ISSF rule books of July and October 2026: finals, phones, trousers, shoes and clothing checks.';

export default function RuleChangesPage() {
  return (
    <Layout>
      <Head>
        <title>{`${TITLE} | SATRF`}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={absoluteUrl('/rules/changes')} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={absoluteUrl('/rules/changes')} />
      </Head>
      <PublicPageShell maxW="4xl">
        <Link href="/rules" className="inline-block py-2 font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy">
          All rules
        </Link>
        <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-satrf-navy">{TITLE}</h1>
        <p className="mt-3 text-lg text-satrf-grayBlue">
          ISSF changed its rule book twice in 2026. These are the changes that matter most for 50&nbsp;m
          prone and 3-position.
        </p>

        {RULE_CHANGES.map(({ since, changes }) => (
          <section key={since} aria-label={`Since ${since}`} className="mt-10">
            <h2 className="font-heading text-2xl font-bold text-satrf-navy">Since {since}</h2>
            <div className="mt-4 divide-y divide-[#E3E8E5] rounded-lg border-t-4 border-satrf-gold bg-white px-5 shadow-sm sm:px-6">
              {changes.map(({ title, now, before, rule, page }) => (
                <article key={title} className="py-5">
                  <h3 className="font-heading text-xl font-bold text-satrf-green">{title}</h3>
                  <p className="mt-2 leading-relaxed text-satrf-darkGray">{now}</p>
                  <p className="mt-2 text-satrf-grayBlue">
                    <strong>Before:</strong> {before}
                  </p>
                  <div className="mt-1">
                    <RuleSourceLink rule={rule} page={page} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

        <p className="mt-8 text-satrf-grayBlue">
          These are short versions for shooters, and not every small change is listed. The rule book decides,
          and the invitation to a match can have its own rules.
        </p>
      </PublicPageShell>
    </Layout>
  );
}
