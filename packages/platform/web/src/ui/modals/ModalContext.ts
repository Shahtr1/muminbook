import type { ButtonProps } from '@chakra-ui/react';
import { createContext, type ReactNode } from 'react';

export interface ConfirmationOptions {
  title?: ReactNode;
  body?: ReactNode;
  yesLabel?: string;
  yesVariant?: ButtonProps['variant'];
}

export const ModalContext = createContext<{
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
} | null>(null);
