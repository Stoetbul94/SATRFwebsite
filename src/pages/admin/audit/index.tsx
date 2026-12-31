import { useCallback, useState, useEffect } from 'react';
import Head from 'next/head';
import {
  Box,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Text,
  Badge,
  Select,
  HStack,
} from '@chakra-ui/react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminTableCard from '@/components/admin/AdminTableCard';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminTableSkeleton from '@/components/admin/AdminTableSkeleton';
import AdminLoadError from '@/components/admin/AdminLoadError';
import { useAdminRoute } from '@/hooks/useAdminRoute';
import { useProtectedRoute } from '@/contexts/AuthContext';
import { ADMIN_ACTION_LABELS, adminActionColor, adminActionLabel } from '@/lib/adminActionLabels';
import type { HistoryEntry } from '@/lib/adminHistory';
import { getAdminToken } from '@/lib/adminToken';

export default function AdminAudit() {
  useProtectedRoute();
  const { isAdmin, isLoading: authLoading } = useAdminRoute();
  const [actions, setActions] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionFilter, setActionFilter] = useState<string>('all');

  const fetchAuditLog = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAdminToken();
      if (!token) throw new Error('Not logged in');

      const response = await fetch(`/api/admin/audit?action=${encodeURIComponent(actionFilter)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch audit log');
      setActions((await response.json()).actions || []);
      setLoadFailed(false);
    } catch (error) {
      console.error('Error fetching audit log:', error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    if (isAdmin) void fetchAuditLog();
  }, [isAdmin, fetchAuditLog]);

  if (authLoading) {
    return (
      <AdminLayout>
        <AdminPageHeader title="History" subtitle="Everything the admins changed, newest first" />
        <AdminTableSkeleton columns={4} />
      </AdminLayout>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <AdminLayout>
      <Head>
        <title>History - SATRF Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <AdminPageHeader title="History" subtitle="Everything the admins changed, newest first" />

      <Box bg="bg.surface" p={4} borderRadius="lg" borderWidth="1px" borderColor="border.default" mb={4} boxShadow="sm">
        <HStack wrap="wrap" spacing={3}>
          <Text fontSize="sm" color="text.muted">Show only:</Text>
          <Select
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            w="300px"
            maxW="100%"
          >
            <option value="all">All actions</option>
            {Object.entries(ADMIN_ACTION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </HStack>
      </Box>

      <AdminTableCard>
        {loading ? (
          <AdminTableSkeleton columns={4} />
        ) : loadFailed ? (
          <AdminLoadError what="The history" onRetry={() => void fetchAuditLog()} />
        ) : (
        <Table variant="admin" size="sm">
          <Thead>
            <Tr>
              <Th>What</Th>
              <Th>About</Th>
              <Th>By</Th>
              <Th>When</Th>
            </Tr>
          </Thead>
          <Tbody>
            {actions.length === 0 ? (
              <Tr>
                <Td colSpan={4} p={0} border={0}>
                  <AdminEmptyState title="Nothing here yet" description="Changes made by admins will appear here." />
                </Td>
              </Tr>
            ) : (
              actions.map((action) => (
                <Tr key={action.id}>
                  <Td data-card="title">
                    <Badge colorScheme={adminActionColor(action.action)} textTransform="none" whiteSpace="normal">
                      {adminActionLabel(action.action)}
                    </Badge>
                  </Td>
                  <Td data-label="About">{action.about || '—'}</Td>
                  <Td data-label="By" title={action.adminEmail ?? undefined}>
                    {action.adminName}
                  </Td>
                  <Td data-label="When">
                    {new Date(action.timestamp).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })}
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
        )}
      </AdminTableCard>
    </AdminLayout>
  );
}
