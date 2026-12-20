import { Button, Popover, Portal, Text, Wrap } from '@chakra-ui/react';
import { useState } from 'react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { PersonalFileDialog } from '../sidebar/PersonalFileDialog';

const examples = [
  { size: 'sm', label: 'Small', showArrow: false },
  { size: 'md', label: 'Medium', showArrow: false },
  { size: 'lg', label: 'Large with arrow', showArrow: true },
] as const;

export function SuhufPopoverPreview() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sampleName, setSampleName] = useState('');
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Wrap>
        {examples.map(({ size, label, showArrow }) => (
          <Popover.Root
            key={size}
            size="xs"
            positioning={{ placement: 'bottom-start' }}
          >
            <Popover.Trigger asChild>
              <Button size="xs" variant="outline">
                {label}
              </Button>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner>
                <XPopoverContent
                  aria-label={`${label} Suhuf popover`}
                  size={size}
                  showArrow={showArrow}
                >
                  <Popover.Body>Sample reading notes</Popover.Body>
                </XPopoverContent>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
        ))}
        <Button size="xs" variant="outline" onClick={() => setDialogOpen(true)}>
          Open Suhuf file dialog
        </Button>
      </Wrap>
      {dialogOpen && (
        <PersonalFileDialog
          operation={{ action: 'file', parentPath: 'my-files' }}
          pending={false}
          onClose={() => setDialogOpen(false)}
          onSubmit={(name) => {
            setSampleName(name);
            setDialogOpen(false);
          }}
        />
      )}
      {sampleName && (
        <Text role="status">Created sample file {sampleName}.</Text>
      )}
    </WindowAppearanceContext.Provider>
  );
}
