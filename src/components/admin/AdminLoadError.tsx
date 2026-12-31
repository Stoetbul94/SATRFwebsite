import { Button, Text, VStack } from '@chakra-ui/react';

interface AdminLoadErrorProps {
  /** What could not be loaded, for example "The events". */
  what: string;
  onRetry: () => void;
}

/** Shown when loading failed, so a fault never looks like an empty list. */
export default function AdminLoadError({ what, onRetry }: AdminLoadErrorProps) {
  return (
    <VStack py={12} px={6} spacing={3} textAlign="center" role="alert">
      <Text fontWeight="semibold" color="text.primary">
        {what} could not be loaded.
      </Text>
      <Text color="text.muted" fontSize="sm" maxW="sm">
        This does not mean that the list is empty. Check your internet connection and try again.
      </Text>
      <Button variant="satrf" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </VStack>
  );
}
