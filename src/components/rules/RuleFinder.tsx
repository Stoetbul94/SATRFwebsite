import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiSearch } from 'react-icons/fi';
import { EXAMPLE_QUERIES, TOPIC_SHORTCUTS } from '@/data/rulesTaxonomy';
import {
  excerptAround,
  highlightParts,
  searchRules,
  type RuleSearchEntry,
  type RulesIndexPayload,
} from '@/lib/rulesSearch';
import { ruleViewerHref } from '@/lib/rulesDownloads';

const DISCIPLINES = [
  { id: '50m-rifle-prone', label: '50 m prone' },
  { id: '50m-rifle-3p', label: '50 m 3-position' },
];
const PAGE_SIZE = 8;
const MOST = 40;
const fieldClass =
  'min-h-[48px] w-full rounded-md border border-[#9FB0A7] bg-white px-3 text-base text-satrf-navy focus:border-satrf-green focus:outline-none focus:ring-2 focus:ring-satrf-green';
const linkClass =
  'min-h-[44px] font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy';

const one = (value: string | string[] | undefined, other = '') => (typeof value === 'string' ? value : other);

/** The search box. The rest of the page (children) makes room for the results during a search. */
export default function RuleFinder({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const [payload, setPayload] = useState<RulesIndexPayload | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('all');
  const [discipline, setDiscipline] = useState('all');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [ready, setReady] = useState(false);
  const active = search !== '' || topic !== 'all' || discipline !== 'all';

  // The search is kept in the address, so Back returns to the same results.
  useEffect(() => {
    if (!router.isReady || ready) return;
    const start = one(router.query.q);
    setQ(start);
    setSearch(start.trim());
    setTopic(one(router.query.topic, 'all'));
    setDiscipline(one(router.query.discipline, 'all'));
    setReady(true);
  }, [router.isReady, router.query, ready]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (!ready) return;
    setShown(PAGE_SIZE);
    const query = {
      ...(search ? { q: search } : {}),
      ...(topic !== 'all' ? { topic } : {}),
      ...(discipline !== 'all' ? { discipline } : {}),
    };
    if (new URLSearchParams(query).toString() === new URLSearchParams(window.location.search).toString()) return;
    void router.replace({ pathname: '/rules', query }, undefined, { shallow: true, scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the router changes on every replace
  }, [search, topic, discipline, ready]);

  // The text of the rule book is large, so it is only fetched for someone who searches.
  const wanted = active || q !== '';
  useEffect(() => {
    if (!wanted || payload) return;
    let cancelled = false;
    setLoadError(false);
    fetch('/data/rules-search-index.json')
      .then((response) => {
        if (!response.ok) throw new Error('index missing');
        return response.json();
      })
      .then((data: RulesIndexPayload) => !cancelled && setPayload(data))
      .catch(() => !cancelled && setLoadError(true));
    return () => {
      cancelled = true;
    };
  }, [wanted, payload]);

  const results = useMemo(
    () => (payload && active ? searchRules(payload.entries, { q: search, topic, discipline, limit: MOST }) : []),
    [payload, active, search, topic, discipline]
  );

  const clear = () => {
    setQ('');
    setSearch('');
    setTopic('all');
    setDiscipline('all');
  };

  return (
    <>
      <form role="search" className="mt-6 rounded-lg bg-satrf-green p-4 sm:p-6" onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }}>
        <div className="grid gap-3 md:grid-cols-[1fr_13rem_12rem]">
          <div className="relative">
            <FiSearch aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-satrf-grayBlue" />
            <input
              type="search"
              aria-label="Search the rule book"
              placeholder="A word or a rule number"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={`${fieldClass} pl-11`}
            />
          </div>
          <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={fieldClass}>
            <option value="all">All topics</option>
            {TOPIC_SHORTCUTS.map(({ id, label }) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
          <select aria-label="Match" value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={fieldClass}>
            <option value="all">All matches</option>
            {DISCIPLINES.map(({ id, label }) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </div>
        {!active && (
          <p className="mt-2 flex flex-wrap items-center gap-x-4 text-white/85">
            For example:
            {EXAMPLE_QUERIES.map((example) => (
              <button key={example} type="button" className="min-h-[44px] font-semibold text-white underline underline-offset-4 hover:text-[#F0C04F]" onClick={() => { setQ(example); setSearch(example); }}>
                {example}
              </button>
            ))}
          </p>
        )}
      </form>

      {active ? (
        <section aria-label="Search results" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <p aria-live="polite" className="font-semibold text-satrf-navy">
              {loadError
                ? 'The search could not be loaded. Please try again later, or open the rule book.'
                : !payload
                  ? 'Searching the rule book…'
                  : results.length === 0
                    ? 'Nothing found. Try another word, or fewer choices.'
                    : results.length === MOST
                      ? `The best ${MOST} results`
                      : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
            </p>
            <button type="button" className={linkClass} onClick={clear}>
              Clear the search
            </button>
          </div>
          <ol className="m-0 mt-3 list-none space-y-3 p-0">
            {results.slice(0, shown).map((entry) => (
              <Result key={entry.id} entry={entry} query={search} />
            ))}
          </ol>
          {results.length > shown && (
            <button type="button" className={`${linkClass} mt-4`} onClick={() => setShown(MOST)}>
              Show all {results.length} results
            </button>
          )}
        </section>
      ) : (
        children
      )}
    </>
  );
}

function Result({ entry, query }: { entry: RuleSearchEntry; query: string }) {
  const { pdfUrl, page, ruleNumber, heading, documentTitle, text } = entry;
  const place = [ruleNumber && `Rule ${ruleNumber}`, page && `page ${page}`].filter(Boolean).join(', ');
  return (
    <li className="rounded-lg bg-white p-5 shadow-sm">
      <Link
        href={ruleViewerHref({ pdfUrl, page, ruleNumber, heading })}
        className="font-heading text-lg font-bold text-satrf-green underline underline-offset-4 hover:text-satrf-navy"
      >
        {place.charAt(0).toUpperCase() + place.slice(1)}
      </Link>
      <p className="mt-0.5 text-sm text-satrf-grayBlue">{documentTitle}</p>
      <p className="mt-2 leading-relaxed text-satrf-darkGray">
        {highlightParts(excerptAround(text, query), query).map((part, i) =>
          part.hit ? (
            <mark key={i} className="bg-[#F6E3B0] text-inherit">{part.t}</mark>
          ) : (
            <span key={i}>{part.t}</span>
          )
        )}
      </p>
    </li>
  );
}
