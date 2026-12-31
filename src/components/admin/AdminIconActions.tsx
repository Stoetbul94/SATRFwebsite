import { Box, Button, HStack, Tooltip, type ButtonProps } from '@chakra-ui/react';
import type { ReactElement } from 'react';

export interface AdminIconAction {
  /** Full name, for the tooltip and for screen readers. */
  label: string;
  /** Short name next to the icon on phones, where there are no tooltips. */
  short: string;
  icon: ReactElement;
  onClick: () => void;
  colorScheme?: ButtonProps['colorScheme'];
  variant?: ButtonProps['variant'];
  isDisabled?: boolean;
}

export default function AdminIconActions({ actions }: { actions: AdminIconAction[] }) {
  return (
    <HStack spacing={2} wrap={{ base: 'wrap', md: 'nowrap' }}>
      {actions.map((action) => (
        <Tooltip key={action.label} label={action.label} hasArrow openDelay={400}>
          <Button
            aria-label={action.label}
            leftIcon={action.icon}
            iconSpacing={{ base: 2, md: 0 }}
            size="sm"
            minW={8}
            minH={{ base: '40px', md: 8 }}
            px={{ base: 3, md: 0 }}
            variant={action.variant ?? 'outline'}
            colorScheme={action.colorScheme ?? 'green'}
            onClick={action.onClick}
            isDisabled={action.isDisabled}
          >
            <Box as="span" display={{ base: 'inline', md: 'none' }}>
              {action.short}
            </Box>
          </Button>
        </Tooltip>
      ))}
    </HStack>
  );
}
