'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Flex,
  Button,
  Text,
  IconButton,
  VStack,
  HStack,
  Collapse,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
} from '@chakra-ui/react';
import { FiChevronDown, FiMenu, FiX } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import FlagStripe from '@/components/brand/FlagStripe';
import SatrfNavEmblem from '@/components/brand/SatrfNavEmblem';
import UserNavMenu from '@/components/layout/UserNavMenu';
import dynamic from 'next/dynamic';

const NotificationBell = dynamic(
  () => import('@/components/notifications/NotificationBell'),
  { ssr: false },
);

const MAIN_LINKS = [
  { href: '/events', label: 'Events' },
  { href: '/scores', label: 'Scores' },
  { href: '/scores/leaderboard', label: 'Leaderboard' },
  { href: '/coaching', label: 'Coaching' },
  { href: '/rules', label: 'Rules' },
];

const MORE_LINKS = [
  { href: '/toolbox', label: 'Toolbox' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/donate', label: 'Donate' },
];

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => setIsMobileMenuOpen((o) => !o);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = async () => {
    await logout();
  };

  const NavLink = ({
    href,
    children,
    onClick,
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <Link href={href} onClick={onClick}>
      <Text
        px={{ base: 3, lg: 2, xl: 3 }}
        py={2}
        rounded="md"
        fontSize={{ base: 'sm', md: 'md', lg: 'sm', xl: 'md' }}
        fontWeight="700"
        fontFamily="heading"
        letterSpacing="0.05em"
        textTransform="uppercase"
        color="whiteAlpha.900"
        _hover={{ bg: 'whiteAlpha.200' }}
        transition="all 0.2s"
      >
        {children}
      </Text>
    </Link>
  );

  return (
    <Box as="header" bg="brand" shadow="md" position="relative">
      <FlagStripe position="absolute" bottom={0} left={0} right={0} thickness={3} opacity={1} />
      <Box maxW="7xl" mx="auto" px={{ base: 3, sm: 6, lg: 8 }} py={{ base: 2, md: 3 }}>
        <Flex justify="space-between" align="center" minH={{ base: '16', md: '20' }} gap={2}>
          <Box flexShrink={0} minW={0}>
            <SatrfNavEmblem showWordmark />
          </Box>

          <Box as="nav" aria-label="Main" display={{ base: 'none', lg: 'block' }} flex={1}>
            <HStack spacing={{ base: 0, xl: 1 }} justify="center">
              {MAIN_LINKS.map((link) => (
                <NavLink key={link.href} href={link.href}>{link.label}</NavLink>
              ))}
              <Menu isLazy>
                <MenuButton
                  as={Button}
                  variant="ghost"
                  px={{ base: 3, lg: 2, xl: 3 }}
                  fontSize={{ base: 'sm', xl: 'md' }}
                  fontWeight="700"
                  fontFamily="heading"
                  letterSpacing="0.05em"
                  textTransform="uppercase"
                  color="whiteAlpha.900"
                  _hover={{ bg: 'whiteAlpha.200' }}
                  _active={{ bg: 'whiteAlpha.300' }}
                  rightIcon={<FiChevronDown />}
                >
                  More
                </MenuButton>
                <MenuList minW="180px" shadow="lg" borderColor="border.subtle">
                  {MORE_LINKS.map((link) => (
                    <MenuItem
                      key={link.href}
                      as={Link}
                      href={link.href}
                      color="text.primary"
                      fontWeight="medium"
                    >
                      {link.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </Menu>
            </HStack>
          </Box>

          <HStack spacing={2} flexShrink={0}>
            {isAuthenticated && user ? (
              <NotificationBell />
            ) : null}
            <Box display={{ base: 'none', lg: 'block' }}>
              {isAuthenticated && user ? (
                <UserNavMenu user={user} onLogout={handleLogout} />
              ) : (
                <HStack spacing={3}>
                  <NavLink href="/login">Login</NavLink>
                  <Link href="/register">
                    <Button size="md" variant="satrfGold">
                      Create account
                    </Button>
                  </Link>
                </HStack>
              )}
            </Box>

            <Box display={{ base: 'block', lg: 'none' }}>
              <IconButton
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                icon={isMobileMenuOpen ? <FiX /> : <FiMenu />}
                variant="ghost"
                color="white"
                _hover={{ bg: 'whiteAlpha.200' }}
                onClick={toggleMobileMenu}
                size="md"
              />
            </Box>
          </HStack>
        </Flex>
      </Box>

      <Collapse in={isMobileMenuOpen} animateOpacity>
        <Box display={{ base: 'block', lg: 'none' }} bg="satrf.green.800" pb={3}>
          <VStack spacing={1} px={2} pt={2} align="stretch">
            <NavLink href="/" onClick={closeMobileMenu}>Home</NavLink>
            {[...MAIN_LINKS, ...MORE_LINKS].map((link) => (
              <NavLink key={link.href} href={link.href} onClick={closeMobileMenu}>
                {link.label}
              </NavLink>
            ))}

            {isAuthenticated && user ? (
              <UserNavMenu
                user={user}
                onLogout={handleLogout}
                variant="stack"
                onNavigate={closeMobileMenu}
              />
            ) : (
              <>
                <NavLink href="/login" onClick={closeMobileMenu}>Login</NavLink>
                <Link href="/register" onClick={closeMobileMenu}>
                  <Button variant="satrfGold" w="calc(100% - 1rem)" mx={2} mt={2}>
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </VStack>
        </Box>
      </Collapse>
    </Box>
  );
}
