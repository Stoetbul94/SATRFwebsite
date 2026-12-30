import type { GetServerSideProps } from 'next';

/** Legacy entry page. Entries are taken on the event page itself. */
export default function EventRegistrationRedirect() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  redirect: {
    destination: `/events/${encodeURIComponent(String(params?.id ?? ''))}#entries`,
    permanent: false,
  },
});
