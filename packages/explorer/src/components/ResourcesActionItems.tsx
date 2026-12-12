import { ActionItems } from './ActionItems';
import { useTogglePinResource } from '../hooks/useTogglePinResource';
import { useCachedResource } from '../hooks/useCachedResource';

export const ResourcesActionItems = ({
  resource,
  pathFromUrl,
  onRename,
  onMoveToTrash,
  onRestore,
  onDelete,
  onMove,
  onCopy,
}) => {
  const cachedResource = useCachedResource(resource._id, pathFromUrl);
  const current = cachedResource || resource;

  const { _id: id, type, pinned } = current;

  const { toggle: togglePinResource, isPinPending } = useTogglePinResource();

  const togglePin = () => {
    togglePinResource({ id, pinned });
  };

  return (
    <ActionItems
      variant="resources"
      type={type}
      pinned={pinned}
      isPinPending={isPinPending}
      onRename={() => onRename(current)}
      onMoveToTrash={() => onMoveToTrash(current)}
      onCopy={() => onCopy(current)}
      onMoveToFolder={() => onMove(current)}
      onRestore={() => onRestore(current)}
      onDelete={() => onDelete(current)}
      onPin={togglePin}
    />
  );
};
