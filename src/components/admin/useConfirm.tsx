import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Button,
} from '@chakra-ui/react';

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  /** Red button for actions that remove something or block someone. */
  danger?: boolean;
}

/**
 * One "are you sure?" window for the whole admin panel.
 * Usage: `if (!(await confirm({ ... }))) return;` and render `confirmDialog`.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const resolveRef = useRef<((ok: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolveRef.current?.(false);
        resolveRef.current = resolve;
        setOptions(next);
        setIsOpen(true);
      }),
    []
  );

  const answer = (ok: boolean) => {
    resolveRef.current?.(ok);
    resolveRef.current = null;
    setIsOpen(false);
  };

  const confirmDialog = (
    <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={() => answer(false)} isCentered>
      <AlertDialogOverlay>
        <AlertDialogContent mx={4}>
          <AlertDialogHeader fontSize="lg" fontWeight="bold">
            {options?.title}
          </AlertDialogHeader>
          <AlertDialogBody>{options?.message}</AlertDialogBody>
          <AlertDialogFooter>
            <Button ref={cancelRef} variant="ghost" onClick={() => answer(false)}>
              Cancel
            </Button>
            {options?.danger ? (
              <Button colorScheme="red" ml={3} onClick={() => answer(true)}>
                {options.confirmLabel}
              </Button>
            ) : (
              <Button variant="satrf" ml={3} onClick={() => answer(true)}>
                {options?.confirmLabel}
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogOverlay>
    </AlertDialog>
  );

  return { confirm, confirmDialog };
}
