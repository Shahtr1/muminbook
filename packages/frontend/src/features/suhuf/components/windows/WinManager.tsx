import {
  chakra,
  Flex,
  Input,
  Text,
  useBreakpointValue,
  useDisclosure,
} from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { useEffect, useState } from 'react';
import { RiCheckboxFill, RiCloseCircleFill } from 'react-icons/ri';
import { useWindows } from '@/features/suhuf/hooks/useWindows';
import { useDeleteWindow } from '@/features/suhuf/hooks/useDeleteWindow';
import { useLocation, useNavigate } from 'react-router-dom';
import { BsPencilFill } from 'react-icons/bs';
import ConfirmationModal from '@/ui/modals/ConfirmationModal';
import { useRenameSuhuf } from '@/features/suhuf/hooks/useRenameSuhuf';
import { getPreviousNonWindowPath } from '@/app/navigation/updateNavigationPath';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

const windowActionProps = {
  type: 'button',
  display: 'grid',
  placeItems: 'center',
  h: '100%',
  py: 0,
  w: 7,
  flexShrink: 0,
  cursor: 'pointer',
  focusVisibleRing: 'inside',
} as const;

export const WinManager = ({ onEmpty, closeWindowId, minimizeWindowId }) => {
  const { text, icon, brand, surface, isWin: windowMode } = useSemanticColors();
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const { mutate: renameSuhuf } = useRenameSuhuf();
  const { mutate: deleteWindow } = useDeleteWindow();
  const navigate = useNavigate();
  const location = useLocation();
  const { open: isOpen, onOpen: openModal, onClose } = useDisclosure();
  const textDisabledColor = text.disabled;
  const hoverBg = brand.hover;
  const winModeHoverBg = icon.hover;
  const activeWindowColor = surface.content;
  const inActiveWindowColor = surface.base;
  const { windows = [] } = useWindows();

  const [editModes, setEditModes] = useState<Record<string, boolean>>({});
  const [editedTitles, setEditedTitles] = useState<Record<string, string>>({});
  const [pendingCloseId, setPendingCloseId] = useState<string | null>(null);

  useEffect(() => {
    onEmpty?.(windows.length === 0);
  }, [windows.length]);

  useEffect(() => {
    if (closeWindowId) {
      closeWindow(closeWindowId);
    }
  }, [closeWindowId]);

  useEffect(() => {
    if (minimizeWindowId) {
      navigate(getPreviousNonWindowPath());
    }
  }, [minimizeWindowId]);

  const startEdit = (typeId, currentTitle) => {
    setEditModes((prev) => ({ ...prev, [typeId]: true }));
    setEditedTitles((prev) => ({ ...prev, [typeId]: currentTitle }));
  };

  const cancelEdit = (typeId) => {
    setEditModes((prev) => ({ ...prev, [typeId]: false }));
    setEditedTitles((prev) => {
      const updated = { ...prev };
      delete updated[typeId];
      return updated;
    });
  };

  const confirmEdit = (typeId) => {
    const newTitle = editedTitles[typeId];
    renameSuhuf({ id: typeId, title: newTitle });
    cancelEdit(typeId);
  };

  if (!windows.length) return null;

  const closeWindow = (typeId) => {
    const windowToClose = windows.find((w) => w.typeId._id === typeId);
    if (!windowToClose) return;

    const isActive = isActiveWindow(typeId);
    const remainingWindows = windows.filter((w) => w.typeId._id !== typeId);

    if (isActive) {
      if (remainingWindows.length > 0) {
        const next = remainingWindows[0];
        navigate(`/suhuf/${next.typeId._id}`);
      } else navigate('/', { replace: true });
    }

    deleteWindow({
      id: windowToClose._id,
      typeId,
      type: 'suhuf',
    });
  };

  const openWindow = (id) => {
    navigate(`/suhuf/${id}`);
  };

  const isActiveWindow = (id) => {
    return location.pathname === `/suhuf/${id}`;
  };

  return (
    <>
      <Flex
        px={isSmallScreen ? 3 : 1}
        h="win-manager-height"
        flexShrink={0}
        w="100%"
        overflowX="auto"
        gap="1px"
      >
        {windows.map((win) => {
          const { _id, typeId: type } = win;
          const isEditing = editModes[type._id];

          return (
            <Flex
              key={_id}
              bgColor={
                windowMode
                  ? isActiveWindow(type._id)
                    ? activeWindowColor
                    : inActiveWindowColor
                  : 'brand.500'
              }
              _hover={{
                bgColor: windowMode
                  ? isActiveWindow(type._id)
                    ? activeWindowColor
                    : winModeHoverBg
                  : hoverBg,
              }}
              overflow="hidden"
              borderTopRadius="md"
              border="1px solid"
              borderBottom="none"
              borderColor={windowMode ? activeWindowColor : 'brand.500'}
              flex="1 1 0"
              minW="144px"
              maxW="180px"
            >
              {isEditing ? (
                <Flex
                  w="100%"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                      cancelEdit(type._id);
                    }
                  }}
                >
                  <Input
                    size="xs"
                    variant={windowMode ? 'wn' : undefined}
                    aria-label="Window title"
                    h="100%"
                    py={0}
                    flex="1"
                    minW={0}
                    value={editedTitles[type._id]}
                    onChange={(e) =>
                      setEditedTitles((prev) => ({
                        ...prev,
                        [type._id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
                        confirmEdit(type._id);
                      }
                      if (e.key === 'Escape') {
                        cancelEdit(type._id);
                      }
                    }}
                    autoFocus
                  />

                  <Tooltip
                    content="Confirm"
                    showArrow={!windowMode}
                    variant={windowMode ? 'inverted' : undefined}
                    positioning={{
                      placement: 'top',
                    }}
                  >
                    <chakra.button
                      {...windowActionProps}
                      aria-label="Confirm rename"
                      _hover={{ color: 'green.600' }}
                      color={windowMode ? 'green.500' : 'white'}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => confirmEdit(type._id)}
                    >
                      <RiCheckboxFill size="17px" />
                    </chakra.button>
                  </Tooltip>

                  <Tooltip
                    content="Cancel"
                    showArrow={!windowMode}
                    variant={windowMode ? 'inverted' : undefined}
                    positioning={{
                      placement: 'top',
                    }}
                  >
                    <chakra.button
                      {...windowActionProps}
                      aria-label="Cancel rename"
                      _hover={{ color: 'red.500' }}
                      color="red.600"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => cancelEdit(type._id)}
                    >
                      <RiCloseCircleFill size="17px" />
                    </chakra.button>
                  </Tooltip>
                </Flex>
              ) : (
                <>
                  <Tooltip
                    content={type.title}
                    showArrow={!windowMode}
                    variant={windowMode ? 'inverted' : undefined}
                    positioning={{
                      placement: 'top',
                    }}
                  >
                    <chakra.button
                      type="button"
                      cursor="pointer"
                      flex="1"
                      minW={0}
                      h="100%"
                      px={2}
                      py={0}
                      textAlign="start"
                      focusVisibleRing="inside"
                      fontSize="text12"
                      fontWeight="600"
                      whiteSpace="nowrap"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      onClick={() => openWindow(type._id)}
                      color={
                        windowMode
                          ? isActiveWindow(type._id)
                            ? 'brand.500'
                            : textDisabledColor
                          : undefined
                      }
                    >
                      {type.title}
                    </chakra.button>
                  </Tooltip>

                  <Flex>
                    <Tooltip
                      content="Rename window"
                      showArrow={!windowMode}
                      variant={windowMode ? 'inverted' : undefined}
                      positioning={{
                        placement: 'top',
                      }}
                    >
                      <chakra.button
                        {...windowActionProps}
                        aria-label="Rename window"
                        _hover={
                          windowMode && isActiveWindow(type._id)
                            ? { color: 'brand.600' }
                            : undefined
                        }
                        color={
                          windowMode
                            ? isActiveWindow(type?._id)
                              ? 'brand.500'
                              : textDisabledColor
                            : undefined
                        }
                        onClick={() => startEdit(type._id, type.title)}
                      >
                        <BsPencilFill size="16px" />
                      </chakra.button>
                    </Tooltip>
                    {!isActiveWindow(type._id) && (
                      <Tooltip
                        content="Delete window"
                        showArrow={!windowMode}
                        variant={windowMode ? 'inverted' : undefined}
                        positioning={{
                          placement: 'top',
                        }}
                      >
                        <chakra.button
                          {...windowActionProps}
                          aria-label="Delete window"
                          _hover={{ color: 'red.600' }}
                          color={
                            windowMode
                              ? isActiveWindow(type?._id)
                                ? undefined
                                : textDisabledColor
                              : undefined
                          }
                          onClick={() => {
                            setPendingCloseId(type._id);
                            openModal();
                          }}
                        >
                          <RiCloseCircleFill size="17px" />
                        </chakra.button>
                      </Tooltip>
                    )}
                  </Flex>
                </>
              )}
            </Flex>
          );
        })}
      </Flex>
      <ConfirmationModal
        isOpen={isOpen}
        onClose={() => {
          setPendingCloseId(null);
          onClose();
        }}
        title="Delete window?"
        yesLabel="Yes"
        noLabel="No"
        yesVariant="danger"
        onSave={() => {
          if (pendingCloseId) {
            closeWindow(pendingCloseId);
            setPendingCloseId(null);
            onClose();
          }
        }}
      >
        <Text>Are you sure you want to delete this window?</Text>
      </ConfirmationModal>
    </>
  );
};
