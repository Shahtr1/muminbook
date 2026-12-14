import { Text } from '@chakra-ui/react';
import ConfirmationModal from '@muminbook/web/ui/modals/ConfirmationModal';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useContext } from 'react';
import type { WindowTab } from './types';

export function WindowCloseConfirmation({
  tab,
  onCancel,
  onConfirm,
}: {
  tab: WindowTab | undefined;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}) {
  const appearance = useContext(WindowAppearanceContext);
  const title = tab?.title?.trim() || tab?.identity.name;
  const closesTab = tab?.local === true;

  return (
    <ConfirmationModal
      isOpen={Boolean(tab)}
      onClose={onCancel}
      title={closesTab && title ? `Close ${title}?` : 'Delete window?'}
      yesLabel={closesTab ? 'Close' : 'Yes'}
      noLabel={closesTab ? 'Cancel' : 'No'}
      yesVariant={closesTab ? 'solid' : 'danger'}
      contentStyles={appearance?.closeDialog}
      onSave={() => {
        if (tab) onConfirm(tab.id);
      }}
    >
      {title && (
        <Text>
          {closesTab
            ? `Close ${title} and remove its tab?`
            : `Delete ${title} and its saved workspace?`}
        </Text>
      )}
    </ConfirmationModal>
  );
}
