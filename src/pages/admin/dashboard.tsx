import { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Box, Button, Flex, Heading, HStack, Text, VStack } from '@chakra-ui/react';
import { FiCheckCircle } from 'react-icons/fi';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminLoadError from '@/components/admin/AdminLoadError';
import AdminLoadingPanel from '@/components/admin/AdminLoadingPanel';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useAuth, useProtectedRoute } from '@/contexts/AuthContext';
import { useAdminRoute } from '@/hooks/useAdminRoute';
import type { AdminHomeData } from '@/lib/adminHome';
import { getAdminToken } from '@/lib/adminToken';
import { formatClosingTime } from '@/lib/eventDisplay';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

function attention(count: number): string {
  if (count === 0) return 'Nothing needs your attention';
  return count === 1 ? '1 thing needs your attention' : `${count} things need your attention`;
}

const eventDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const card = {
  bg: 'bg.surface',
  borderWidth: '1px',
  borderColor: 'border.default',
  borderRadius: 'lg',
  boxShadow: 'sm',
  p: { base: 4, md: 5 },
};

function CardRow({ children, button }: { children: React.ReactNode; button: React.ReactNode }) {
  return (
    <Flex
      {...card}
      direction={{ base: 'column', sm: 'row' }}
      align={{ base: 'stretch', sm: 'center' }}
      justify="space-between"
      gap={4}
    >
      {children}
      {button}
    </Flex>
  );
}

export default function AdminHome() {
  useProtectedRoute();
  const { user } = useAuth();
  const { isAdmin, isLoading } = useAdminRoute();
  const [home, setHome] = useState<AdminHomeData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/home', {
        headers: { Authorization: `Bearer ${await getAdminToken()}` },
      });
      if (!response.ok) throw new Error('Failed to load the start page');
      setHome(await response.json());
    } catch {
      setHome(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (isLoading || loading) {
    return (
      <AdminLayout>
        <AdminLoadingPanel label="Loading…" />
      </AdminLayout>
    );
  }

  if (!isAdmin) return null;

  return (
    <AdminLayout>
      <Head>
        <title>Home - SATRF Admin</title>
      </Head>
      <AdminPageHeader
        title={user?.firstName ? `${greeting()}, ${user.firstName}` : greeting()}
        subtitle={home ? attention(home.tasks.length) : undefined}
      />

      {!home ? (
        <AdminLoadError what="The start page" onRetry={() => void load()} />
      ) : (
        <VStack align="stretch" spacing={8} maxW="960px">
          <VStack as="ul" align="stretch" spacing={3} listStyleType="none" aria-label="To do">
            {home.tasks.length === 0 && (
              <HStack as="li" {...card} spacing={3}>
                <Box color="satrf.green.600">
                  <FiCheckCircle size={22} />
                </Box>
                <Text>Everything is done. New members, messages and missing scores will show up here.</Text>
              </HStack>
            )}
            {home.tasks.map((task) => (
              <Box as="li" key={task.id}>
                <CardRow
                  button={
                    <Button
                      as={Link}
                      href={task.href}
                      variant={task.urgent ? 'satrf' : 'satrfOutline'}
                      aria-label={`${task.button}: ${task.title}`}
                      flexShrink={0}
                    >
                      {task.button}
                    </Button>
                  }
                >
                  <HStack align="flex-start" spacing={4}>
                    <Box
                      aria-hidden
                      mt={2}
                      boxSize="10px"
                      borderRadius="full"
                      flexShrink={0}
                      bg={task.urgent ? 'satrf.flagRed' : 'satrf.gold.500'}
                    />
                    <Box>
                      <Text fontWeight="semibold">{task.title}</Text>
                      <Text fontSize="sm" color="text.muted">
                        {task.detail}
                      </Text>
                    </Box>
                  </HStack>
                </CardRow>
              </Box>
            ))}
          </VStack>

          <Box as="section">
            <Heading as="h2" size="sm" mb={3}>
              Next event
            </Heading>
            {home.nextEvent ? (
              <CardRow
                button={
                  <Button as={Link} href={`/admin/events/${home.nextEvent.id}`} variant="satrfOutline" flexShrink={0}>
                    Open event
                  </Button>
                }
              >
                <Box>
                  <Text fontWeight="semibold">{home.nextEvent.title}</Text>
                  <Text fontSize="sm" color="text.muted">
                    {eventDay(home.nextEvent.date)}
                    {home.nextEvent.location && `, ${home.nextEvent.location}`}
                  </Text>
                  <Text fontSize="sm" color="text.muted">
                    {home.nextEvent.entries} {home.nextEvent.entries === 1 ? 'entry' : 'entries'}
                    {home.nextEvent.registrationDeadline &&
                      `. Closing date: ${formatClosingTime(new Date(home.nextEvent.registrationDeadline))}`}
                  </Text>
                </Box>
              </CardRow>
            ) : (
              <CardRow
                button={
                  <Button as={Link} href="/admin/events?new=1" variant="satrfOutline" flexShrink={0}>
                    Create event
                  </Button>
                }
              >
                <Text>There is no coming event on the website.</Text>
              </CardRow>
            )}
          </Box>

          <Box as="section">
            <Heading as="h2" size="sm" mb={3}>
              What happened lately
            </Heading>
            <Box {...card}>
              {home.recent.length === 0 && <Text color="text.muted">Nothing yet.</Text>}
              <VStack as="ul" align="stretch" spacing={3} listStyleType="none">
                {home.recent.map((entry) => (
                  <Box as="li" key={entry.id}>
                    <Text fontSize="sm">
                      {entry.text}
                      {entry.about && (
                        <Text as="span" fontWeight="semibold">
                          {`: ${entry.about}`}
                        </Text>
                      )}
                    </Text>
                    <Text fontSize="xs" color="text.muted">
                      {entry.admin}, {when(entry.timestamp)}
                    </Text>
                  </Box>
                ))}
              </VStack>
              <Button as={Link} href="/admin/audit" variant="link" color="brand" size="sm" mt={4}>
                See the full history
              </Button>
            </Box>
          </Box>

          <Text fontSize="sm" color="text.muted">
            On the website now: {home.totals.members} members, {home.totals.events} events and {home.totals.scores}{' '}
            scores.
          </Text>
        </VStack>
      )}
    </AdminLayout>
  );
}
