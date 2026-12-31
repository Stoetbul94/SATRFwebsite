import { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Badge, Box, Button, HStack, Link, Text, VStack, useToast } from '@chakra-ui/react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminLoadingPanel from '@/components/admin/AdminLoadingPanel';
import { useProtectedRoute } from '@/contexts/AuthContext';
import { useAdminRoute } from '@/hooks/useAdminRoute';
import { getAdminToken } from '@/lib/adminToken';
import type { ContactMessage } from '@/lib/contactMessages';

const authHeaders = async () => ({
  Authorization: `Bearer ${(await getAdminToken()) ?? ''}`,
  'Content-Type': 'application/json',
});

export default function AdminMessages() {
  useProtectedRoute();
  const { isAdmin, isLoading: authLoading } = useAdminRoute();
  const toast = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch('/api/admin/messages', { headers: await authHeaders() });
      if (!response.ok) throw new Error('Failed to load messages');
      setMessages((await response.json()).messages ?? []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  const toggleStatus = async (message: ContactMessage) => {
    const status = message.status === 'handled' ? 'new' : 'handled';
    try {
      const response = await fetch(`/api/admin/messages/${message.id}`, {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('Failed to update message');
      setMessages((all) => all.map((m) => (m.id === message.id ? { ...m, status } : m)));
    } catch {
      toast({ title: 'Could not update the message', status: 'error', duration: 3000 });
    }
  };

  if (!authLoading && !isAdmin) return null;

  return (
    <AdminLayout>
      <Head>
        <title>Messages - SATRF Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <AdminPageHeader title="Messages" subtitle="Messages sent with the website contact form" />

      {authLoading || loading ? (
        <AdminLoadingPanel />
      ) : failed ? (
        <VStack py={10} spacing={3}>
          <Text>Messages could not be loaded.</Text>
          <Button onClick={() => void load()}>Try again</Button>
        </VStack>
      ) : messages.length === 0 ? (
        <AdminEmptyState title="No messages" description="Contact form messages will appear here." />
      ) : (
        <VStack align="stretch" spacing={4}>
          {messages.map((message) => (
            <Box key={message.id} bg="bg.surface" p={5} borderWidth="1px" borderRadius="lg">
              <HStack justify="space-between" align="start" wrap="wrap" mb={2}>
                <Box>
                  <Text fontWeight="semibold">{message.subject}</Text>
                  <Text fontSize="sm" color="text.muted">
                    {message.name} ·{' '}
                    <Link href={`mailto:${encodeURIComponent(message.email)}`}>{message.email}</Link> ·{' '}
                    {new Date(message.createdAt).toLocaleString('en-ZA')}
                  </Text>
                </Box>
                <HStack>
                  <Badge>{message.category}</Badge>
                  <Badge colorScheme={message.status === 'handled' ? 'green' : 'orange'}>
                    {message.status}
                  </Badge>
                </HStack>
              </HStack>
              <Text whiteSpace="pre-wrap" mb={3}>
                {message.message}
              </Text>
              <Button size="sm" variant="satrfOutline" onClick={() => void toggleStatus(message)}>
                {message.status === 'handled' ? 'Mark as new' : 'Mark as handled'}
              </Button>
            </Box>
          ))}
        </VStack>
      )}
    </AdminLayout>
  );
}
