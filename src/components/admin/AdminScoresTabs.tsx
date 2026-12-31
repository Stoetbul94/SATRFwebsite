import { Button, HStack } from '@chakra-ui/react';
import Link from 'next/link';
import { useRouter } from 'next/router';

const TABS = [
  { label: 'All scores', href: '/admin/scores' },
  { label: 'Add scores', href: '/admin/scores/import' },
  { label: 'Rankings', href: '/admin/rankings', adminOnly: true },
];

/** The three score pages belong together, so the menu needs only one line for them. */
export default function AdminScoresTabs({ isAdmin }: { isAdmin: boolean }) {
  const { pathname } = useRouter();
  return (
    <HStack as="nav" aria-label="Score pages" spacing={2} mb={5} wrap="wrap">
      {TABS.filter((tab) => isAdmin || !tab.adminOnly).map((tab) => (
        <Button
          key={tab.href}
          as={Link}
          href={tab.href}
          size="sm"
          variant={pathname === tab.href ? 'satrf' : 'satrfOutline'}
          aria-current={pathname === tab.href ? 'page' : undefined}
        >
          {tab.label}
        </Button>
      ))}
    </HStack>
  );
}
