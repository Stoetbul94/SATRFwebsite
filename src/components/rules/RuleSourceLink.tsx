import Link from 'next/link';
import { RULES_INDEX_META } from '@/data/rulesIndexMeta';
import type { RuleSource } from '@/data/rulesQuickAnswers';
import { ruleViewerHref } from '@/lib/rulesDownloads';

/** Opens the current rule book at the page of the rule. */
export default function RuleSourceLink({ rule, page }: Pick<RuleSource, 'rule' | 'page'>) {
  return (
    <Link
      href={ruleViewerHref({ pdfUrl: RULES_INDEX_META.currentRulebook.localPath, page, ruleNumber: rule })}
      className="inline-block py-1 text-sm font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy"
    >
      Rule {rule}, page {page}
    </Link>
  );
}
