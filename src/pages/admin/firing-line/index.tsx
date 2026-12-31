import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import {
  Box,
  Button,
  HStack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  useToast,
  Text,
} from '@chakra-ui/react';
import { FiEdit, FiPlus, FiTrash2 } from 'react-icons/fi';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminTableCard from '@/components/admin/AdminTableCard';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminTableSkeleton from '@/components/admin/AdminTableSkeleton';
import AdminStatusBadge from '@/components/admin/AdminStatusBadge';
import AdminLoadingPanel from '@/components/admin/AdminLoadingPanel';
import AdminLoadError from '@/components/admin/AdminLoadError';
import { useConfirm } from '@/components/admin/useConfirm';
import { useProtectedRoute } from '@/contexts/AuthContext';
import { useContentEditorRoute } from '@/hooks/useContentEditorRoute';
import { auth } from '@/lib/firebase';
import type { InsightDocument } from '@/lib/insightsServer';
import { formatIsoDate } from '@/lib/firestoreSerialize';

const getToken = async (): Promise<string | null> => {
  const fresh = await auth.currentUser?.getIdToken().catch(() => null);
  if (fresh) return fresh;
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
};

export default function AdminFiringLineIndex() {
  useProtectedRoute();
  const { isContentEditor, isLoading } = useContentEditorRoute();
  const toast = useToast();
  const [insights, setInsights] = useState<InsightDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const fetchInsights = async () => {
    try {
      const token = await getToken();
      if (!token) throw new Error('Not logged in');
      const res = await fetch('/api/admin/insights', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load insights');
      const data = await res.json();
      setInsights(data.insights ?? []);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isContentEditor) fetchInsights();
  }, [isContentEditor]);

  const { confirm, confirmDialog } = useConfirm();

  const handleDelete = async (id: string, title: string) => {
    const ok = await confirm({
      title: `Delete "${title}"?`,
      message: 'The post will be removed from the website. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;

    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`/api/admin/insights/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      toast({ title: 'Deleted', status: 'success', duration: 3000 });
      setInsights((prev) => prev.filter((item) => item.id !== id));
    } catch {
      toast({
        title: 'Error',
        description: 'Could not delete post.',
        status: 'error',
        duration: 4000,
      });
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <AdminLoadingPanel label="Loading Firing Line…" />
      </AdminLayout>
    );
  }

  if (!isContentEditor) return null;

  return (
    <AdminLayout>
      <Head>
        <title>Firing Line — SATRF Admin</title>
      </Head>

      <AdminPageHeader
        title="Firing Line"
        subtitle="Draft, publish and manage articles for the public insights hub"
        actions={
          <Button
            as={Link}
            href="/admin/firing-line/new"
            leftIcon={<FiPlus />}
            colorScheme="green"
            size="sm"
          >
            New article
          </Button>
        }
      />

      <AdminTableCard>
        {loading ? (
          <AdminTableSkeleton columns={5} rows={4} />
        ) : loadFailed ? (
          <AdminLoadError what="The articles" onRetry={() => void fetchInsights()} />
        ) : insights.length === 0 ? (
          <AdminEmptyState
            title="No articles yet"
            description="Create your first Firing Line article to show on the homepage and /insights."
            action={
              <Button as={Link} href="/admin/firing-line/new" colorScheme="green" size="sm">
                New article
              </Button>
            }
          />
        ) : (
          <Box overflowX="auto">
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th>Title</Th>
                  <Th>Status</Th>
                  <Th>Featured</Th>
                  <Th>Published</Th>
                  <Th textAlign="right">Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {insights.map((item) => (
                  <Tr key={item.id}>
                    <Td data-card="title">
                      <Text fontWeight="medium" noOfLines={1}>
                        {item.title}
                      </Text>
                      <Text fontSize="xs" color="text.muted">
                        /insights/{item.slug}
                      </Text>
                    </Td>
                    <Td data-label="Status">
                      <AdminStatusBadge
                        status={item.status === 'published' ? 'active' : 'draft'}
                      />
                    </Td>
                    <Td data-label="Featured">{item.featured ? 'Yes' : '—'}</Td>
                    <Td data-label="Published">{formatIsoDate(item.publishedAt)}</Td>
                    <Td data-card="actions">
                      <HStack spacing={1} justify={{ base: 'flex-start', md: 'flex-end' }}>
                        {item.status === 'published' && item.slug && (
                          <Button
                            as="a"
                            href={`/insights/${item.slug}`}
                            target="_blank"
                            size="xs"
                            variant="ghost"
                          >
                            View
                          </Button>
                        )}
                        <Button
                          as={Link}
                          href={`/admin/firing-line/${item.id}`}
                          size="xs"
                          leftIcon={<FiEdit />}
                          variant="outline"
                        >
                          Edit
                        </Button>
                        <Button
                          size="xs"
                          leftIcon={<FiTrash2 />}
                          colorScheme="red"
                          variant="ghost"
                          onClick={() => handleDelete(item.id, item.title)}
                        >
                          Delete
                        </Button>
                      </HStack>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        )}
      </AdminTableCard>
      {confirmDialog}
    </AdminLayout>
  );
}
