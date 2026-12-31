import { GetStaticProps } from 'next';
import Head from 'next/head';
import Layout from '@/components/layout/Layout';
import NewYearGreeting from '@/components/home/NewYearGreeting';
import HomeHero from '@/components/home/HomeHero';
import HomeMatches from '@/components/home/HomeMatches';
import HomeStandings from '@/components/home/HomeStandings';
import HomeDisciplines from '@/components/home/HomeDisciplines';
import HomeNews from '@/components/home/HomeNews';
import HomeFaqSection from '@/components/home/HomeFaqSection';
import HomeClosing from '@/components/home/HomeClosing';
import type { HomeContent } from '@/lib/homeContent';
import { showNewYear } from '@/lib/newYear';
import { absoluteUrl } from '@/lib/siteUrl';
import { buildSportsOrganizationJsonLd } from '@/lib/organizationJsonLd';
import { fetchHomeContentServer } from '@/lib/server/homepageData';

type HomeProps = HomeContent & { newYear: boolean };

export default function Home({ bestSeries, upcoming, latestResults, rankings, news, newYear }: HomeProps) {
  return (
    <Layout>
      <Head>
        <title>SATRF – South African Target Rifle Federation | Target Rifle Shooting</title>
        <meta
          name="description"
          content="SATRF — competitive target rifle shooting in South Africa. Events, scores, coaching and development resources for prone, 3-position and F-Class."
        />
        <link rel="canonical" href={absoluteUrl('/')} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="SATRF — South African Target Rifle Federation" />
        <meta property="og:title" content="The home of competitive target rifle shooting in South Africa" />
        <meta
          property="og:description"
          content="Create a SATRF website account to follow competitions, scores, coaching and development resources for target rifle shooting in South Africa."
        />
        <meta property="og:url" content={absoluteUrl('/')} />
        <meta property="og:image" content={absoluteUrl('/brand/satrf-brand-banner.png')} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="theme-color" content="#070D1E" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildSportsOrganizationJsonLd()),
          }}
        />
      </Head>
      {newYear && <NewYearGreeting />}
      <HomeHero bestSeries={bestSeries} />
      <HomeMatches upcoming={upcoming} />
      <HomeStandings latestResults={latestResults} rankings={rankings} />
      <HomeDisciplines />
      <HomeNews items={news} />
      <HomeFaqSection />
      <HomeClosing />
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => ({
  props: {
    ...(JSON.parse(JSON.stringify(await fetchHomeContentServer())) as HomeContent),
    newYear: showNewYear(),
  },
  revalidate: 60,
});
