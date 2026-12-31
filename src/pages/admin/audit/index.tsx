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
import { getAdminToken } from '@/lib/adminToken';

interface AdminAction {
  id: string;
  adminId: string;
  adminEmail?: string;
  action: string;
  targetId?: string;
  details?: any;
  timestamp: string;
}

export default function AdminAudit() {
  useProtectedRoute();
  const { isAdmin, isLoading: authLoading } = useAdminRoute();
  const [actions, setActions] = useState<AdminAction[]>([]);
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
        <AdminPageHeader title="Audit Log" subtitle="View all admin actions and system events" />
        <AdminTableSkeleton columns={5} />
      </AdminLayout>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <AdminLayout>
      <Head>
        <title>Admin Audit Log - SATRF</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <AdminPageHeader title="Audit Log" subtitle="View all admin actions and system events" />

      <Box bg="bg.surface" p={4} borderRadius="lg" borderWidth="1px" borderColor="border.default" mb={4} boxShadow="sm">
        <HStack wrap="wrap" spacing={3}>
          <Text fontSize="sm" color="text.muted">Filter by action:</Text>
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
          <AdminTableSkeleton columns={5} />
        ) : loadFailed ? (
          <AdminLoadError what="The Audit Log" onRetry={() => void fetchAuditLog()} />
        ) : (
        <Table variant="admin" size="sm">
          <Thead>
            <Tr>
              <Th>Timestamp</Th>
              <Th>Admin</Th>
              <Th>Action</Th>
              <Th>Target ID</Th>
              <Th>Details</Th>
            </Tr>
          </Thead>
          <Tbody>
            {actions.length === 0 ? (
              <Tr>
                <Td colSpan={5} p={0} border={0}>
                  <AdminEmptyState title="No audit log entries" description="Admin actions will appear here as they occur." />
                </Td>
              </Tr>
            ) : (
              actions.map((action) => (
                <Tr key={action.id}>
                  <Td>{new Date(action.timestamp).toLocaleString()}</Td>
                  <Td>{action.adminEmail || action.adminId}</Td>
                  <Td>
                    <Badge colorScheme={adminActionColor(action.action)} textTransform="none">
                      {adminActionLabel(action.action)}
                    </Badge>
                  </Td>
                  <Td>
                    <Text fontSize="sm" fontFamily="mono">
                      {action.targetId || '-'}
                    </Text>
                  </Td>
                  <Td>
                    {action.details ? (
                      <Text fontSize="sm" maxW="300px" isTruncated>
                        {JSON.stringify(action.details)}
                      </Text>
                    ) : (
                      '-'
                    )}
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
