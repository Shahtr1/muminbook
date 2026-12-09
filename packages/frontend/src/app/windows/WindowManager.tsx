import {
  chakra,
  Flex,
  Input,
  Text,
  useBreakpointValue,
  useDisclosure,
} from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { useState } from 'react';
import { RiCheckboxFill, RiCloseCircleFill } from 'react-icons/ri';
import { BsPencilFill } from 'react-icons/bs';
import ConfirmationModal from '@/ui/modals/ConfirmationModal';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import type { WindowTab } from './types';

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

export const WindowManager = ({
  tabs,
  activeWindowId,
  onOpen,
  onClose: onCloseWindow,
}: {
  tabs: WindowTab[];
  activeWindowId?: string;
  onOpen: (tab: WindowTab) => void;
  onClose: (id: string) => void;
}) => {
  const { text, icon, brand, surface, isWin: windowMode } = useSemanticColors();
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const { open: isOpen, onOpen: openModal, onClose } = useDisclosure();
  const textDisabledColor = text.disabled;
  const hoverBg = brand.hover;
  const winModeHoverBg = icon.hover;
  const activeWindowColor = surface.content;
  const inActiveWindowColor = surface.base;

  const [editModes, setEditModes] = useState<Record<string, boolean>>({});
  const [editedTitles, setEditedTitles] = useState<Record<string, string>>({});
  const [pendingCloseId, setPendingCloseId] = useState<string | null>(null);

  const startEdit = (id: string, currentTitle = '') => {
    setEditModes((prev) => ({ ...prev, [id]: true }));
    setEditedTitles((prev) => ({ ...prev, [id]: currentTitle }));
  };

  const cancelEdit = (id: string) => {
    setEditModes((prev) => ({ ...prev, [id]: false }));
    setEditedTitles((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const confirmEdit = (tab: WindowTab) => {
    tab.rename(editedTitles[tab.id]);
    cancelEdit(tab.id);
  };

  if (!tabs.length) return null;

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
        {tabs.map((tab) => {
          const { id, title } = tab;
          const isEditing = editModes[id];
          const isActive = id === activeWindowId;

          return (
            <Flex
              key={id}
              bgColor={
                windowMode
                  ? isActive
                    ? activeWindowColor
                    : inActiveWindowColor
                  : 'brand.500'
              }
              _hover={{
                bgColor: windowMode
                  ? isActive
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
                      cancelEdit(id);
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
                    value={editedTitles[id]}
                    onChange={(e) =>
                      setEditedTitles((prev) => ({
                        ...prev,
                        [id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
                        confirmEdit(tab);
                      }
                      if (e.key === 'Escape') {
                        cancelEdit(id);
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
                      onClick={() => confirmEdit(tab)}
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
                      onClick={() => cancelEdit(id)}
                    >
                      <RiCloseCircleFill size="17px" />
                    </chakra.button>
                  </Tooltip>
                </Flex>
              ) : (
                <>
                  <Tooltip
                    content={title}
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
                      onClick={() => onOpen(tab)}
                      color={
                        windowMode
                          ? isActive
                            ? 'brand.500'
                            : textDisabledColor
                          : undefined
                      }
                    >
                      {title}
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
                          windowMode && isActive
                            ? { color: 'brand.600' }
                            : undefined
                        }
                        color={
                          windowMode
                            ? isActive
                              ? 'brand.500'
                              : textDisabledColor
                            : undefined
                        }
                        onClick={() => startEdit(id, title)}
                      >
                        <BsPencilFill size="16px" />
                      </chakra.button>
                    </Tooltip>
                    {!isActive && (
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
                              ? isActive
                                ? undefined
                                : textDisabledColor
                              : undefined
                          }
                          onClick={() => {
                            setPendingCloseId(id);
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
            onCloseWindow(pendingCloseId);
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
