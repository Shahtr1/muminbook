import type { ResourceActions, ResourceItemData } from '../files/types';
import { Folder } from './Folder';
import { File } from './File';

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
