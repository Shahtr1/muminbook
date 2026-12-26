import { Button } from '@chakra-ui/react';
import { sadaIdentity } from '@muminbook/sada';
import { Link } from 'react-router-dom';
import { androidSadaDownloadsPath } from './sadaPaths';

export function AndroidSadaShortcut({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <Button
      asChild
      variant="outline"
      size={compact ? 'sm' : 'md'}
      minH={compact ? '64px' : '80px'}
      h="auto"
      w={compact ? '96px' : undefined}
      display="flex"
      flexDirection="column"
      gap={2}
      px={compact ? 2 : 5}
      py={compact ? 2 : 4}
      rounded={compact ? '2xl' : 'xl'}
      fontWeight="normal"
    >
      <Link to={androidSadaDownloadsPath} aria-label="Sada Downloads">
        <sadaIdentity.icon dimensions={compact ? 36 : 64} />
        Sada
      </Link>
    </Button>
  );
}
