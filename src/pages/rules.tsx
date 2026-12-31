import Head from 'next/head';
import type { GetStaticProps } from 'next';
import Layout from '../components/layout/Layout';
import PublicPageShell from '@/components/layout/PublicPageShell';
import LatestRuleChanges from '@/components/rules/LatestRuleChanges';
import RuleFinder from '@/components/rules/RuleFinder';
import RuleQuickAnswers from '@/components/rules/RuleQuickAnswers';
import { RULES_INDEX_META } from '@/data/rulesIndexMeta';
import { issfRuleDocuments, issfSourceUrl } from '@/data/issf-rules';
import { absoluteUrl } from '@/lib/siteUrl';
import { downloadFileName, formatFileSize } from '@/lib/rulesDownloads';
import { groupLibrary, libraryTitle } from '@/lib/rulesLibrary';
import { readIssfLocalFileSizes } from '@/lib/issfRuleFileSizes';

const LIBRARY = groupLibrary(issfRuleDocuments);
const CHECKED_ON = new Date(RULES_INDEX_META.lastCheckedAgainstIssf).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const textLink = 'font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy';

export default function RulesPage({ fileSizes = {} }: { fileSizes?: Record<string, number> }) {
  const { title, effectiveDate, localPath } = RULES_INDEX_META.currentRulebook;

  return (
    <Layout>
      <Head>
        <title>Target Rifle Rules and Rule Book Search | SATRF</title>
        <meta
          name="description"
          content="Match times, shots, rifle weight and clothing rules for 50 m prone and 3-position, with a search through the official ISSF rule book."
        />
        <link rel="canonical" href={absoluteUrl('/rules')} />
      </Head>
      <PublicPageShell>
        <h1 className="font-heading text-4xl font-bold tracking-tight text-satrf-navy">Rules</h1>
        <p className="mt-3 max-w-2xl text-lg text-satrf-grayBlue">
          The rules shooters ask about most, and a search through the official ISSF rule book for 50&nbsp;m
          prone and 3-position.
        </p>

        <RuleFinder>
          <LatestRuleChanges />
          <RuleQuickAnswers />
        </RuleFinder>

        <section aria-labelledby="book-heading" className="mt-12">
          <h2 id="book-heading" className="font-heading text-2xl font-bold text-satrf-navy">
            Official documents
          </h2>
          <div
            data-testid="current-rulebook"
            className="mt-5 flex flex-col gap-5 rounded-lg bg-white p-5 shadow-sm sm:p-6 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <h3 className="font-heading text-xl font-bold text-satrf-green">{title}</h3>
              <p className="mt-1 text-satrf-darkGray">In force since {effectiveDate}.</p>
              <p className="mt-1 text-sm text-satrf-grayBlue">
                We last compared it with the <a href={issfSourceUrl} target="_blank" rel="noopener noreferrer" className={textLink}>ISSF website</a> on {CHECKED_ON}.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={localPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-satrf-green px-6 font-semibold text-white hover:bg-satrf-navy"
              >
                Open the rule book
              </a>
              <a
                href={localPath}
                download={downloadFileName(localPath)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-satrf-green px-6 font-semibold text-satrf-green hover:bg-satrf-green hover:text-white"
              >
                Download it
              </a>
            </div>
          </div>

          <div className="mt-5 divide-y divide-[#E3E8E5] rounded-lg bg-white px-5 shadow-sm sm:px-6">
            {LIBRARY.map(({ name, docs }) => (
              <details key={name}>
                <summary className="min-h-[56px] cursor-pointer py-4 font-semibold text-satrf-navy">
                  {name} <span className="font-normal text-satrf-grayBlue">({docs.length})</span>
                </summary>
                <ul className="m-0 list-none p-0 pb-4">
                  {docs.map((doc) => (
                    <li key={doc.id} className="py-2">
                      <a href={doc.localPath ?? doc.pdfUrl} target="_blank" rel="noopener noreferrer" className={textLink}>
                        {libraryTitle(doc.title)}
                      </a>
                      <span className="text-sm text-satrf-grayBlue">
                        {doc.status === 'superseded' && ' Old version, no longer in force.'}
                        {fileSizes[doc.id] ? ` ${formatFileSize(fileSizes[doc.id])}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="fclass-heading" className="mt-12">
          <h2 id="fclass-heading" className="font-heading text-2xl font-bold text-satrf-navy">
            Shooting F-Class?
          </h2>
          <p className="mt-2 max-w-3xl text-satrf-darkGray">
            F-Class Open and F-TR have their own rules, and the ISSF rules on this page do not apply to them.
            We do not have those rules on the website yet. Please look at the details of your event.
          </p>
        </section>
      </PublicPageShell>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async () => ({
  props: { fileSizes: readIssfLocalFileSizes() },
});
