import type {
  ResourceActions,
  ResourceItemData,
} from '@/features/explorer/types';
import { Folder } from '@/features/explorer/components/Folder';
import { File } from '@/features/explorer/components/File';

export const ResourceItem = ({
  resource,
  folderPath,
  width,
  onClickFolder,
  onClickFile,
  ...handlers
}: ResourceActions & {
  resource: ResourceItemData;
  folderPath?: string;
  width?: string | number;
  onClickFolder?: () => void;
  onClickFile?: () => void;
}) => {
  if (resource.type === 'folder') {
    return (
      <Folder
        resource={resource}
        width={width}
        folderPath={folderPath}
        onClick={onClickFolder}
        {...handlers}
      />
    );
  }
  return (
    <File
      resource={resource}
      width={width}
      folderPath={folderPath}
      onClick={onClickFile}
      {...handlers}
    />
  );
};
