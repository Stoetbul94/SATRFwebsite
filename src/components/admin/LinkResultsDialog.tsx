import { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  VStack,
  useToast,
} from '@chakra-ui/react';
import MemberLinkedScoresTable from '@/components/admin/MemberLinkedScoresTable';
import { getAdminToken } from '@/lib/adminToken';
import type {
  LinkableRegistrationPreview,
  LinkableScorePreview,
  LinkedScorePreview,
} from '@/lib/memberLink';

export interface LinkPreview {
  memberId: string;
  memberName: string;
  scores: LinkableScorePreview[];
  registrations: LinkableRegistrationPreview[];
  linkedScores: LinkedScorePreview[];
  linkedRegistrations: LinkableRegistrationPreview[];
}

export async function fetchLinkPreview(memberId: string): Promise<LinkPreview> {
  const response = await fetch(`/api/admin/users/${memberId}/link-history`, {
    headers: { Authorization: `Bearer ${await getAdminToken()}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Earlier results could not be loaded');
  return data;
}

const day = (date: string) => (date ? new Date(date).toLocaleDateString('en-ZA') : 'No date');
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function groupByName(scores: LinkableScorePreview[]) {
  const groups = new Map<string, LinkableScorePreview[]>();
  for (const score of scores) {
    const name = score.shooterName.trim();
    groups.set(name, [...(groups.get(name) ?? []), score]);
  }
  // Names that are exactly the same come first.
  return Array.from(groups, ([name, list]) => ({ name, list, same: list[0].match === 'same' })).sort(
    (a, b) => Number(b.same) - Number(a.same)
  );
}

interface Props {
  preview: LinkPreview;
  justApproved: boolean;
  onClose: () => void;
}

/** Shows results that were typed in before the member had an account, and links the chosen ones. */
export default function LinkResultsDialog({ preview, justApproved, onClose }: Props) {
  const toast = useToast();
  const groups = groupByName(preview.scores);
  const [chosen, setChosen] = useState<string[]>(groups.filter((g) => g.same).map((g) => g.name));
  const [saving, setSaving] = useState(false);

  const scoreIds = groups.filter((g) => chosen.includes(g.name)).flatMap((g) => g.list.map((s) => s.id));
  const { registrations } = preview;
  const nothingNew = groups.length === 0 && registrations.length === 0;

  const link = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${preview.memberId}/link-history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getAdminToken()}`,
        },
        body: JSON.stringify({ scoreIds }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Please try again.');
      toast({ title: 'Linked', description: data.message, status: 'success', duration: 5000 });
      onClose();
    } catch (error) {
      toast({
        title: 'Nothing was linked',
        description: error instanceof Error ? error.message : 'Please try again.',
        status: 'error',
        duration: 6000,
      });
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} size="lg" scrollBehavior="inside" closeOnOverlayClick={!saving}>
      <ModalOverlay />
      <ModalContent mx={4}>
        <ModalHeader pr={12}>
          {nothingNew
            ? `Earlier results of ${preview.memberName}`
            : `Do these belong to ${preview.memberName}?`}
        </ModalHeader>
        <ModalCloseButton isDisabled={saving} />
        <ModalBody>
          <VStack align="stretch" spacing={4}>
            {justApproved && <Text>{preview.memberName} is approved and can log in.</Text>}
            {nothingNew && <Text>There are no results waiting to be linked to this member.</Text>}

            {groups.length > 0 && (
              <>
                <Text>
                  These results were saved without an account. Tick the names that are this person.
                </Text>
                {groups.map(({ name, list, same }) => (
                  <Box key={name} borderWidth="1px" borderRadius="md" p={3}>
                    <Checkbox
                      isChecked={chosen.includes(name)}
                      onChange={(e) =>
                        setChosen((now) =>
                          e.target.checked ? [...now, name] : now.filter((n) => n !== name)
                        )
                      }
                    >
                      <Text as="span" fontWeight="semibold">
                        {name}
                      </Text>{' '}
                      ({count(list.length, 'result', 'results')})
                    </Checkbox>
                    {!same && (
                      <Text fontSize="sm" color="orange.700" pl={6}>
                        The name is spelled differently. Tick it only if you are sure.
                      </Text>
                    )}
                    <VStack as="ul" align="stretch" spacing={1} pl={6} mt={2} listStyleType="none">
                      {list.map((score) => (
                        <Text as="li" key={score.id} fontSize="sm" color="text.muted">
                          {score.eventName || 'Event'}, {day(score.date)}
                          {score.club ? `, ${score.club}` : ''}
                          {score.clubMismatch ? ' (other club)' : ''}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                ))}
              </>
            )}

            {registrations.length > 0 && (
              <Box>
                <Text>These match entries used the same email address and are linked too:</Text>
                {registrations.map((entry) => (
                  <Text key={entry.id} fontSize="sm" color="text.muted">
                    {entry.eventTitle || 'Event'}, {entry.name}
                  </Text>
                ))}
              </Box>
            )}

            {!justApproved && preview.linkedScores.length > 0 && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Already linked ({preview.linkedScores.length})
                </Text>
                <MemberLinkedScoresTable scores={preview.linkedScores} />
              </Box>
            )}
          </VStack>
        </ModalBody>
        <ModalFooter gap={2} flexWrap="wrap">
          <Button variant="ghost" onClick={onClose} isDisabled={saving}>
            {nothingNew ? 'Close' : 'Not now'}
          </Button>
          {!nothingNew && (
            <Button
              variant="satrf"
              onClick={link}
              isLoading={saving}
              isDisabled={scoreIds.length === 0 && registrations.length === 0}
            >
              {scoreIds.length > 0 ? `Link ${count(scoreIds.length, 'result', 'results')}` : 'Link entries'}
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
