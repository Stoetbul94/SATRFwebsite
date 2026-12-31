import Image from 'next/image';
import Link from 'next/link';
import { FIRING_LINE_TYPE_LABELS, type FiringLineItem } from '@/lib/firingLineContent';

function NewsCard({ item }: { item: FiringLineItem }) {
  const external = item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};

  return (
    <Link href={item.href} {...external} className="group block">
      {item.type === 'notice' ? (
        <div className="flex aspect-[16/10] items-end rounded-md bg-satrf-navy p-5">
          <span className="border-l-4 border-satrf-gold pl-3 font-heading text-lg font-bold text-white">
            Official notice
          </span>
        </div>
      ) : (
        <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-gray-200">
          <Image
            src={item.image}
            alt=""
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            unoptimized={item.image.startsWith('http')}
          />
        </div>
      )}
      <p className="mt-4 text-sm text-satrf-grayBlue">{FIRING_LINE_TYPE_LABELS[item.type]}</p>
      <h3 className="mt-1 font-heading text-lg font-bold text-satrf-navy group-hover:underline">
        {item.title}
        {item.external && <span className="sr-only"> (opens in a new tab)</span>}
      </h3>
      {item.summary && (
        <p className="mt-2 line-clamp-3 text-satrf-grayBlue">{item.summary}</p>
      )}
    </Link>
  );
}

export default function HomeNews({ items }: { items: FiringLineItem[] }) {
  if (items.length === 0) return null;

  return (
    <section
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      aria-labelledby="news-heading"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <h2 id="news-heading" className="font-heading text-3xl font-bold text-satrf-navy sm:text-4xl">
          From the firing line
        </h2>
        <Link
          href="/insights"
          className="font-semibold text-satrf-green underline underline-offset-4 hover:text-satrf-navy"
        >
          See all news and articles
        </Link>
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
