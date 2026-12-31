import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import {
  Box,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  HStack,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  useToast,
  Badge,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Text,
} from '@chakra-ui/react';
import { FiEdit, FiTrash2, FiSearch } from 'react-icons/fi';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminScoresTabs from '@/components/admin/AdminScoresTabs';
import AdminTableCard from '@/components/admin/AdminTableCard';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminTableSkeleton from '@/components/admin/AdminTableSkeleton';
import AdminStatusBadge from '@/components/admin/AdminStatusBadge';
import AdminIconActions from '@/components/admin/AdminIconActions';
import ManualEntryComponent from '@/components/admin/ManualEntryComponent';
import AdminLoadError from '@/components/admin/AdminLoadError';
import { useConfirm } from '@/components/admin/useConfirm';
import { useAdminRoute } from '@/hooks/useAdminRoute';
import { useProtectedRoute } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';
import { DISCIPLINES } from '@/lib/issf';
import { formatScoreTotalDisplay } from '@/lib/rankingsDisplay';
import type { Score } from '@/types/scores';

type AdminScoreRow = Score & { linkedMemberName?: string | null };

const getToken = async (): Promise<string | null> => {
  const fresh = await auth.currentUser?.getIdToken().catch(() => null);
  if (fresh) return fresh;
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
};

export default function AdminScores() {
  useProtectedRoute();
  const { isAdmin, canScore, isLoading: authLoading } = useAdminRoute({ allowScorer: true });
  const router = useRouter();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [scores, setScores] = useState<AdminScoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const latestRequest = useRef(0);
  const { confirm, confirmDialog } = useConfirm();
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  /** The search text once typing pauses, so not every letter asks the server. */
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [linkFilter, setLinkFilter] = useState<string>('all');

  const [selectedScore, setSelectedScore] = useState<Score | null>(null);

  useEffect(() => {
    if (router.query.status) setStatusFilter(router.query.status as string);
  }, [router.query]);

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchTerm.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchScores = useCallback(async () => {
    if (!canScore) return;
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current;
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) throw new Error('Not logged in');
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (disciplineFilter !== 'all') params.append('discipline', disciplineFilter);
      if (linkFilter !== 'all') params.append('link', linkFilter);
      if (searchQuery) params.append('search', searchQuery);
      const response = await fetch(`/api/admin/scores?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch scores');
      const data = await response.json();
      // A slow answer to an older search must not replace the newer one.
      if (!isLatest()) return;
      setScores(data.scores || []);
      setLoadFailed(false);
    } catch (error) {
      console.error('Error fetching scores:', error);
      if (isLatest()) setLoadFailed(true);
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [canScore, statusFilter, disciplineFilter, linkFilter, searchQuery]);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const handleEdit = (score: Score) => {
    setSelectedScore(score);
    onOpen();
  };

  const handleEditSuccess = (result: { message?: string }) => {
    toast({
      title: 'Success',
      description: result.message || 'Score updated',
      status: 'success',
      duration: 3000,
    });
    onClose();
    setSelectedScore(null);
    fetchScores();
  };

  const handleEditError = (error: string) => {
    toast({ title: 'Error', description: error, status: 'error', duration: 5000 });
  };

  const handleDelete = async (score: AdminScoreRow) => {
    const ok = await confirm({
      title: `Delete the score of ${score.shooterName}?`,
      message: `${disciplineLabel(score.discipline)}, ${score.eventName || 'no event name'}. The score will be removed from the results and the rankings.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      const token = await getToken();
      if (!token) return;
      const response = await fetch(`/api/admin/scores/${score.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        toast({ title: 'Success', description: 'Score deleted', status: 'success', duration: 3000 });
        setScores((prev) => prev.filter((s) => s.id !== score.id));
      } else {
        throw new Error('Failed to delete score');
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete score', status: 'error', duration: 3000 });
    }
  };

  const disciplineLabel = (d: string) => DISCIPLINES[d as keyof typeof DISCIPLINES]?.label || d;

  if (authLoading) {
    return (
      <AdminLayout>
        <AdminPageHeader title="Scores" subtitle="Find, check and correct scores" />
        <AdminTableSkeleton columns={11} />
      </AdminLayout>
    );
  }

  if (!canScore) return null;

  return (
    <AdminLayout>
      <Head>
        <title>Admin Scores - SATRF</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <AdminPageHeader title="Scores" subtitle="Find, check and correct scores" />
      <AdminScoresTabs isAdmin={isAdmin} />

      <Box bg="bg.surface" p={4} borderRadius="lg" borderWidth="1px" borderColor="border.default" mb={4} boxShadow="sm">
        <HStack spacing={4} wrap="wrap">
          <Box flex="1" minW="240px">
            <InputGroup>
              <InputLeftElement pointerEvents="none">
                <FiSearch />
              </InputLeftElement>
              <Input
                placeholder="Search by shooter, club, or event..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </InputGroup>
          </Box>
          <Select value={disciplineFilter} onChange={(e) => setDisciplineFilter(e.target.value)} w={{ base: '100%', md: '220px' }}>
            <option value="all">All Disciplines</option>
            {Object.values(DISCIPLINES).map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} w={{ base: '100%', md: '180px' }}>
            <option value="all">All Status</option>
            <option value="official">Official</option>
            <option value="provisional">Provisional</option>
          </Select>
          <Select value={linkFilter} onChange={(e) => setLinkFilter(e.target.value)} w={{ base: '100%', md: '180px' }}>
            <option value="all">All Links</option>
            <option value="linked">Linked</option>
            <option value="unlinked">Unlinked</option>
          </Select>
        </HStack>
      </Box>

      <AdminTableCard>
        {loading && (scores.length === 0 || loadFailed) ? (
          <AdminTableSkeleton columns={11} />
        ) : loadFailed ? (
          <AdminLoadError what="The scores" onRetry={() => void fetchScores()} />
        ) : (
        <Table opacity={loading ? 0.5 : 1} aria-busy={loading} variant="admin" size="sm">
          <Thead>
            <Tr>
              <Th>Shooter</Th>
              <Th>Event</Th>
              <Th>Member</Th>
              <Th>Club</Th>
              <Th>Discipline</Th>
              <Th>Category</Th>
              <Th isNumeric>Total</Th>
              <Th isNumeric>Inner 10s</Th>
              <Th>Status</Th>
              <Th>Date</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {scores.length === 0 ? (
              <Tr>
                <Td colSpan={11} p={0} border={0}>
                  <AdminEmptyState
                    icon={FiSearch}
                    title="No scores found"
                    description="Try adjusting filters or import scores to get started."
                  />
                </Td>
              </Tr>
            ) : (
              scores.map((score) => (
                <Tr key={score.id}>
                  <Td data-card="title" fontWeight="medium">{score.shooterName}</Td>
                  <Td data-label="Event" maxW="180px" isTruncated title={score.eventName}>
                    {score.eventName || '—'}
                  </Td>
                  <Td data-label="Member">
                    {score.linkedMemberName ? (
                      <Text color="teal.600" fontSize="sm" fontWeight="medium">
                        {score.linkedMemberName}
                      </Text>
                    ) : (
                      <Badge colorScheme="gray" fontSize="0.65em">
                        Unlinked
                      </Badge>
                    )}
                  </Td>
                  <Td data-label="Club">{score.club || '-'}</Td>
                  <Td data-label="Discipline">{disciplineLabel(score.discipline)}</Td>
                  <Td data-label="Category" textTransform="capitalize">
                    {score.category}
                    {score.isVeteran && (
                      <Badge ml={1} colorScheme="yellow" fontSize="0.65em">
                        Vet
                      </Badge>
                    )}
                  </Td>
                  <Td data-label="Total" isNumeric fontWeight="semibold">
                    {formatScoreTotalDisplay(score)}
                  </Td>
                  <Td data-label="Inner 10s" isNumeric>{score.innerTens || 0}</Td>
                  <Td data-label="Status">
                    <AdminStatusBadge status={score.status} />
                  </Td>
                  <Td data-label="Date">{score.date ? new Date(score.date).toLocaleDateString() : '-'}</Td>
                  <Td data-card="actions">
                    <AdminIconActions
                      actions={[
                        { label: 'Edit score', short: 'Edit', icon: <FiEdit />, onClick: () => handleEdit(score) },
                        ...(isAdmin
                          ? [
                              {
                                label: 'Delete score',
                                short: 'Delete',
                                icon: <FiTrash2 />,
                                colorScheme: 'red',
                                onClick: () => handleDelete(score),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
        )}
      </AdminTableCard>

      <Modal isOpen={isOpen} onClose={onClose} size="4xl" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent maxW="960px">
          <ModalHeader>
            Edit score — {selectedScore?.shooterName}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            {selectedScore && (
              <ManualEntryComponent
                key={selectedScore.id}
                editScore={selectedScore}
                onEditCancel={onClose}
                onImportSuccess={handleEditSuccess}
                onImportError={handleEditError}
                isLoading={saving}
                setIsLoading={setSaving}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
      {confirmDialog}
    </AdminLayout>
  );
}
