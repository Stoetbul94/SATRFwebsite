import { Box, type BoxProps } from '@chakra-ui/react';

/**
 * On a phone every table row becomes a card, so nothing is hidden to the side.
 * Give each <Td> a data-label with the name of its column. The cell with
 * data-card="title" is the heading and data-card="actions" holds the buttons.
 */
const PHONE_CARDS = {
  // A little tighter than usual, so that the buttons at the end fit on a laptop.
  '@media (min-width: 48em)': { 'th, td': { px: 2.5 } },
  '@media (max-width: 47.99em)': {
    'table, tbody, tr, td': { display: 'block', width: '100%' },
    thead: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' },
    tr: { padding: '12px 0', borderBottom: '1px solid', borderColor: 'border.default' },
    'tr:last-of-type': { borderBottom: 0 },
    'tbody tr td': {
      position: 'relative',
      border: 0,
      background: 'transparent',
      padding: '4px 16px',
      maxWidth: 'none',
      textAlign: 'left',
      whiteSpace: 'normal',
      overflow: 'visible',
      overflowWrap: 'anywhere',
      fontSize: 'sm',
    },
    'tbody tr td[data-label]': { paddingLeft: '124px', minHeight: '28px' },
    'tbody tr td[data-label]::before': {
      content: 'attr(data-label)',
      position: 'absolute',
      left: '16px',
      color: 'text.muted',
      fontWeight: 'normal',
      textTransform: 'none',
    },
    'tbody tr td[data-card="title"]': { fontSize: 'md', fontWeight: 'semibold' },
    'tbody tr td[data-card="actions"]': { paddingTop: '10px' },
  },
};

/** Bordered surface wrapper for admin data tables. */
export default function AdminTableCard({ children, ...props }: BoxProps) {
  return (
    <Box
      bg="bg.surface"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.default"
      boxShadow="sm"
      overflowX="auto"
      sx={PHONE_CARDS}
      {...props}
    >
      {children}
    </Box>
  );
}
