import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import { Global } from '@emotion/react';
import {
  Box,
  Flex,
  VStack,
  HStack,
  Button,
  Badge,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Text,
} from '@chakra-ui/react';
import {
  FiTarget,
  FiCalendar,
  FiUsers,
  FiClock,
  FiHome,
  FiMail,
  FiLogOut,
  FiExternalLink,
  FiGrid,
  FiUser,
  FiEdit,
  FiMoreHorizontal,
} from 'react-icons/fi';
import { isAdminAthlete } from '@/lib/userAthlete';
import FlagStripe from '@/components/brand/FlagStripe';
import AdminLoadingPanel from '@/components/admin/AdminLoadingPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminRoute } from '@/hooks/useAdminRoute';
import { useFiringLineEditorPermission } from '@/hooks/useFiringLineEditorPermission';
import { auth } from '@/lib/firebase';
import type { IconType } from 'react-icons';

interface AdminLayoutProps {
  children: ReactNode;
  /** @deprecated Use AdminPageHeader inside children instead */
  title?: string;
  /** @deprecated Use AdminPageHeader inside children instead */
  description?: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: IconType;
  requiresFiringLineEditor?: boolean;
}

const adminNavItems: NavItem[] = [
  { href: '/admin/dashboard', label: 'Home', icon: FiHome },
  { href: '/admin/users', label: 'Members', icon: FiUsers },
  { href: '/admin/events', label: 'Events', icon: FiCalendar },
  { href: '/admin/scores', label: 'Scores', icon: FiTarget },
  { href: '/admin/messages', label: 'Messages', icon: FiMail },
  { href: '/admin/audit', label: 'History', icon: FiClock },
  {
    href: '/admin/firing-line',
    label: 'Firing Line',
    icon: FiEdit,
    requiresFiringLineEditor: true,
  },
];

const athleteNavItems: NavItem[] = [
  { href: '/dashboard', label: 'My Dashboard', icon: FiGrid },
  { href: '/profile', label: 'My Profile', icon: FiUser },
];

const getToken = async (): Promise<string | null> => {
  const fresh = await auth.currentUser?.getIdToken().catch(() => null);
  if (fresh) return fresh;
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
};

function SidebarLink({ item, isActive, waiting = 0 }: { item: NavItem; isActive: boolean; waiting?: number }) {
  const Icon = item.icon;
  return (
    <Flex
      as={Link}
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      align="center"
      justify="space-between"
      px={3}
      py={2.5}
      minH="44px"
      borderRadius="md"
      bg={isActive ? 'satrf.green.700' : 'transparent'}
      color={isActive ? 'white' : 'whiteAlpha.800'}
      borderLeftWidth="3px"
      borderLeftColor={isActive ? 'satrf.gold.500' : 'transparent'}
      _hover={{ bg: isActive ? 'satrf.green.700' : 'satrf.green.800', color: 'white' }}
      transition="background 0.15s ease, color 0.15s ease"
    >
      <HStack spacing={3}>
        <Icon size={18} aria-hidden />
        <Text fontSize="sm" fontWeight={isActive ? 'semibold' : 'medium'}>
          {item.label}
        </Text>
      </HStack>
      {waiting > 0 && <WaitingBadge count={waiting} />}
    </Flex>
  );
}

function WaitingBadge({ count }: { count: number }) {
  return (
    <Badge bg="satrf.flagRed" color="white" borderRadius="full" px={2} fontSize="2xs" aria-label={`${count} waiting`}>
      {count}
    </Badge>
  );
}

/** How many pages fit in the bar next to "More". */
const BAR_ITEMS = 4;

const barButton = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 1,
  flex: 1,
  minH: '60px',
  fontSize: 'xs',
  position: 'relative',
} as const;

function AdminBottomBar({
  items,
  moreItems,
  isActive,
  waiting,
  onLogout,
}: {
  items: NavItem[];
  moreItems: NavItem[];
  isActive: (href: string) => boolean;
  waiting: Record<string, number>;
  onLogout: () => void;
}) {
  const inMenu = [...items.slice(BAR_ITEMS), ...moreItems];
  const menuActive = inMenu.some((item) => isActive(item.href));
  const menuWaiting = inMenu.reduce((sum, item) => sum + (waiting[item.href] ?? 0), 0);

  const badge = (count: number) =>
    count > 0 && (
      <Box position="absolute" top={1} left="calc(50% + 6px)">
        <WaitingBadge count={count} />
      </Box>
    );

  return (
    <>
      {/* Short messages at the bottom of the screen stay above the bar. */}
      <Global
        styles={{
          '@media (max-width: 47.99em)': { '#chakra-toast-manager-bottom': { marginBottom: '76px !important' } },
        }}
      />
      <Flex
        as="nav"
        aria-label="Admin pages"
        display={{ base: 'flex', md: 'none' }}
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        zIndex="docked"
        bg="satrf.green.900"
        pb="env(safe-area-inset-bottom)"
      >
        {items.slice(0, BAR_ITEMS).map((item) => {
          const active = isActive(item.href);
          return (
            <Box
              key={item.href}
              as={Link}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              color={active ? 'satrf.gold.400' : 'whiteAlpha.900'}
              fontWeight={active ? 'bold' : 'medium'}
              {...barButton}
            >
              <item.icon size={20} aria-hidden />
              {item.label}
              {badge(waiting[item.href] ?? 0)}
            </Box>
          );
        })}
        <Menu placement="top-end" autoSelect={false}>
          <MenuButton
            color={menuActive ? 'satrf.gold.400' : 'whiteAlpha.900'}
            fontWeight={menuActive ? 'bold' : 'medium'}
            {...barButton}
            sx={{ '& > span': { ...barButton, flex: 'none', minH: 0, position: 'static' } }}
          >
            <FiMoreHorizontal size={20} aria-hidden />
            More
            {badge(menuWaiting)}
          </MenuButton>
          <MenuList>
            {inMenu.map((item) => (
              <MenuItem key={item.href} as={Link} href={item.href} icon={<item.icon size={18} />} minH="48px">
                <HStack justify="space-between">
                  <span>{item.label}</span>
                  {(waiting[item.href] ?? 0) > 0 && <WaitingBadge count={waiting[item.href]} />}
                </HStack>
              </MenuItem>
            ))}
            {inMenu.length > 0 && <MenuDivider />}
            <MenuItem as="a" href="/" target="_blank" icon={<FiExternalLink size={18} />} minH="48px">
              View the website
            </MenuItem>
            <MenuItem icon={<FiLogOut size={18} />} minH="48px" onClick={onLogout}>
              Log out
            </MenuItem>
          </MenuList>
        </Menu>
      </Flex>
    </>
  );
}

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const isScorePage = router.pathname.startsWith('/admin/scores');
  const { isAdmin, canScore, isLoading } = useAdminRoute({ allowScorer: isScorePage });
  const { firingLineEditor } = useFiringLineEditorPermission();
  const [waiting, setWaiting] = useState<Record<string, number>>({});

  const visibleNavItems = adminNavItems.filter(
    (item) =>
      (isAdmin || item.href.startsWith('/admin/scores')) &&
      (!item.requiresFiringLineEditor || firingLineEditor)
  );

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setWaiting({
            '/admin/users': data.pendingMembers || 0,
            '/admin/messages': data.newMessages || 0,
          });
        }
      } catch {
        /* badge is best-effort */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, router.pathname]);

  if (isLoading) {
    return (
      <Flex minH="100vh" align="center" justify="center" bg="bg.canvas">
        <AdminLoadingPanel />
      </Flex>
    );
  }

  if (!(isAdmin || (isScorePage && canScore))) return null;

  const isActiveItem = (href: string) =>
    router.pathname.startsWith(href) || (href === '/admin/scores' && router.pathname === '/admin/rankings');

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Flex minH="100vh" bg="bg.canvas">
        {/* Sidebar on a computer. Phones get the bar at the bottom. */}
        <Box
          as="nav"
          aria-label="Admin navigation"
          display={{ base: 'none', md: 'flex' }}
          flexDirection="column"
          w="240px"
          bg="satrf.green.900"
          color="whiteAlpha.800"
          h="100vh"
          overflowY="auto"
          position="sticky"
          top={0}
          py={5}
          px={3}
          flexShrink={0}
          borderRightWidth="1px"
          borderColor="satrf.green.800"
        >
          <HStack mb={8} px={1} spacing={3}>
            <Box
              as="img"
              src="/brand/satrf-emblem.png"
              alt=""
              boxSize="52px"
              objectFit="contain"
              borderRadius="md"
              bg="white"
              p={1}
            />
            <Text fontWeight="bold" fontFamily="heading" color="white">
              SATRF admin
            </Text>
          </HStack>

          <VStack align="stretch" spacing={0.5} flex={1}>
            {visibleNavItems.map((item) => (
              <SidebarLink key={item.href} item={item} isActive={isActiveItem(item.href)} waiting={waiting[item.href]} />
            ))}
          </VStack>

          {user && isAdminAthlete(user) && (
            <Box mt="auto" pt={6} borderTopWidth="1px" borderColor="satrf.green.800">
              <Text fontSize="2xs" color="satrf.gold.400" textTransform="uppercase" letterSpacing="widest" px={3} mb={2}>
                My athlete area
              </Text>
              <VStack align="stretch" spacing={0.5}>
                {athleteNavItems.map((item) => (
                  <SidebarLink key={item.href} item={item} isActive={false} />
                ))}
              </VStack>
            </Box>
          )}
        </Box>

        <AdminBottomBar
          items={visibleNavItems}
          moreItems={user && isAdminAthlete(user) ? athleteNavItems : []}
          isActive={isActiveItem}
          waiting={waiting}
          onLogout={handleLogout}
        />

        {/* Main */}
        <Flex direction="column" flex="1" minW={0}>
          <Box as="header" bg="bg.surface" borderBottomWidth="1px" borderColor="border.default" position="sticky" top={0} zIndex="sticky">
            <Flex px={{ base: 4, md: 6 }} py={3} align="center" justify="space-between" gap={3}>
              <Box minW={0}>
                <Text fontSize="sm" fontWeight="semibold" color="text.primary" fontFamily="heading">
                  {isAdmin ? 'Admin' : 'Event scorer'}
                </Text>
                {user && (
                  <Text fontSize="xs" color="text.muted" noOfLines={1}>
                    {user.firstName} {user.lastName} · {user.email}
                  </Text>
                )}
              </Box>
              <HStack spacing={2} flexShrink={0} display={{ base: 'none', md: 'flex' }}>
                <Link href="/" target="_blank">
                  <Button variant="satrfOutline" size="sm" leftIcon={<FiExternalLink />}>
                    View Site
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" leftIcon={<FiLogOut />} onClick={handleLogout} color="text.muted">
                  <Box as="span" display={{ base: 'none', sm: 'inline' }}>
                    Logout
                  </Box>
                </Button>
              </HStack>
            </Flex>
            <FlagStripe thickness={3} />
          </Box>

          <Box flex="1" p={{ base: 4, md: 6, lg: 8 }} pb={{ base: '100px', md: 8 }} overflowX="auto">
            {(title || description) && (
              <Box mb={6}>
                {title && (
                  <Text fontSize="xl" fontWeight="bold" fontFamily="heading" color="text.primary" mb={description ? 1 : 0}>
                    {title}
                  </Text>
                )}
                {description && (
                  <Text color="text.muted" fontSize="sm">
                    {description}
                  </Text>
                )}
              </Box>
            )}
            {children}
          </Box>
        </Flex>
      </Flex>
    </>
  );
}
