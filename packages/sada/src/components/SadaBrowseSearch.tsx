import { XSearch } from '@muminbook/web/ui/XSearch';
import type { SadaWorkspaceConfig } from '../sadaWorkspace';

export function SadaBrowseSearch({
  category,
  insideGroup,
  value,
  onChange,
}: {
  category: SadaWorkspaceConfig['category'];
  insideGroup?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const placeholder = insideGroup
    ? 'Search by surah'
    : category === 'Reciters'
      ? 'Search reciters'
      : category === 'Playlists'
        ? 'Search playlists'
        : 'Search by surah or reciter';
  return (
    <XSearch
      placeholder={placeholder}
      value={value}
      onChange={(next) => onChange(next.slice(0, 200))}
    />
  );
}
