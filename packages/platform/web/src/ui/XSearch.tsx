import spacings from './theme/spacings';
import {
  Flex,
  IconButton,
  Input,
  Text,
  type InputProps,
  type InputGroupProps,
} from '@chakra-ui/react';
import {
  InputGroup,
  InputLeftElement,
  InputRightElement,
} from './forms/InputGroup';

import { CloseIcon, Search2Icon } from './icons/chakraIcons';
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useClickOutside } from './hooks/useClickOutside';
import { useSemanticColors } from './theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from './theme/hooks/useWindowInputAppearance';
import { WindowAppearanceContext } from './theme/WindowAppearanceContext';

interface SearchProps {
  focused?: boolean;
  onFocusChange?: (focused: boolean) => void;
  onSearch?: (value: string) => void;
  onSubmit?: (value: string, event: KeyboardEvent<HTMLInputElement>) => void;
  value?: string;
  onChange?: (value: string) => void;
  onClear?: () => void;
  expand?: boolean;
  display?: InputGroupProps['display'];
  bgColor?: InputProps['bgColor'];
  color?: InputProps['color'];
  size?: string;
  width?: InputProps['width'];
  height?: InputProps['height'];
  parentWidth?: InputGroupProps['width'];
  variant?: string;
  inputVariant?: InputProps['variant'];
  isNavSearch?: boolean;
  showShortcutHint?: boolean;
  debounceDelay?: number;
  placeholder: string;
  inputAriaLabel?: string;
  showIcon?: boolean;
  showClearButton?: boolean;
  closeOnMobile?: boolean;
  onClose?: () => void;
  clearOnBlur?: boolean;
  dropdownContent?: ReactNode;
  inputTestId?: string;
  clearButtonTestId?: string;
}

export const XSearch = ({
  focused = false,
  onFocusChange,
  onSearch,
  onSubmit,
  value,
  onChange,
  onClear,
  expand = false,
  display = 'flex',
  bgColor,
  color,
  size = 'sm',
  width,
  height,
  parentWidth = '100%',
  variant = 'default',
  inputVariant,
  isNavSearch = false,
  showShortcutHint = true,
  debounceDelay = 300,
  placeholder,
  inputAriaLabel,
  showIcon = true,
  showClearButton = true,
  closeOnMobile = false,
  onClose,
  clearOnBlur = false,
  dropdownContent,
  inputTestId,
  clearButtonTestId,
}: SearchProps) => {
  const { state, border, isWin: windowMode } = useSemanticColors();
  const windowInput = useWindowInputAppearance();
  const { searchAdornmentColor: adornmentColor, searchActionStyles } =
    useContext(WindowAppearanceContext) ?? {};
  const xColor = color || adornmentColor || state.default;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [isFocused, setIsFocused] = useState(focused);
  const [internalSearch, setInternalSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const borderColor = border.light;
  const isControlled = value !== undefined;
  const searchValue = isControlled ? value : internalSearch;
  const normalizedSearchValue =
    typeof searchValue === 'string' ? searchValue : '';
  const shouldShowClearButton =
    showClearButton && normalizedSearchValue.length > 0;
  const shouldShowMobileClose = closeOnMobile && isFocused;
  const shouldShowClose = Boolean(onClose) || shouldShowMobileClose;
  const clearButtonSize = size === 'xs' ? 'xs' : 'sm';
  const clearIconSize = size === 'xs' ? 2 : 2.5;
  const showShortcut =
    isNavSearch && showShortcutHint && !isFocused && !shouldShowClearButton;

  const setSearchValue = (nextValue) => {
    if (!isControlled) {
      setInternalSearch(nextValue);
    }

    onChange?.(nextValue);
  };

  const clearSearch = () => {
    setSearchValue('');
    onClear?.();
  };

  // The compact navbar reveals its input after the host updates its focus state.
  useLayoutEffect(() => {
    setIsFocused(focused);
    if (focused) searchInputRef.current?.focus();
  }, [focused]);

  useClickOutside([wrapperRef, dropdownRef], () => {
    // Close when clicking outside; optionally clear the current value.
    setIsFocused(false);
    if (clearOnBlur) {
      clearSearch();
    }
    onFocusChange?.(false);
  });

  useEffect(() => {
    if (!onSearch) return;

    // Debounce search callbacks so parent consumers are not called on every keystroke.
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      onSearch(normalizedSearchValue);
    }, debounceDelay);

    return () => clearTimeout(debounceRef.current);
  }, [normalizedSearchValue, onSearch, debounceDelay]);

  useEffect(() => {
    if (variant !== 'dropdown' || !isNavSearch) return;
    const handleGlobalKeydown = (event: globalThis.KeyboardEvent) => {
      if (
        !event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        event.metaKey ||
        event.isComposing ||
        event.key.toLowerCase() !== 'k'
      )
        return;

      // Reserve the shortcut before Monaco or another focused control handles it.
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      searchInputRef.current?.focus();
      if (document.activeElement !== searchInputRef.current) {
        setIsFocused(true);
        onFocusChange?.(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeydown, true);

    return () => {
      window.removeEventListener('keydown', handleGlobalKeydown, true);
    };
  }, [variant, isNavSearch, onFocusChange]);

  const handleFocus = () => {
    setIsFocused(true);
    onFocusChange?.(true);
  };

  const closeSearch = () => {
    setIsFocused(false);
    clearSearch();
    onFocusChange?.(false);
    searchInputRef.current?.blur();
    onClose?.();
  };

  const handleInputKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return;
    // Support closing the search quickly with Escape while focused in the input.
    if (e.key === 'Escape') {
      closeSearch();
      return;
    }

    if (e.key === 'Enter') {
      onSubmit?.(normalizedSearchValue, e);
    }
  };

  const dropdown = () => (
    <Flex
      id="dropdown"
      ref={dropdownRef}
      direction="column"
      // Use fixed positioning for nav search so the dropdown anchors below the navbar.
      pos={isNavSearch ? 'fixed' : 'unset'}
      top={
        windowMode
          ? 'var(--window-header-height, 30px)'
          : `${spacings.sizes['navbar-height']}`
      }
      left={isNavSearch ? '50%' : 'unset'}
      transform={isNavSearch ? 'translateX(-50%)' : 'unset'}
      w={isNavSearch ? '99vw' : 'auto'}
      maxW={isNavSearch ? '99vw' : 'auto'}
      border="1px solid"
      borderColor={borderColor}
      borderRadius="sm"
      boxShadow="md"
      zIndex={10}
      mt={1}
    >
      {dropdownContent ??
        // Surface missing dropdown content only in development to avoid noisy production UI.
        (import.meta.env.VITE_NODE_ENV === 'development' && (
          <Text
            fontSize="xs"
            p={2}
            color="red.400"
            bgColor={bgColor}
            textAlign="center"
          >
            Warning: `dropdownContent` is not provided for dropdown variant.
          </Text>
        ))}
    </Flex>
  );

  return (
    <InputGroup
      ref={wrapperRef}
      display={display}
      flex={{ md: expand && isFocused ? 1 : expand ? 0.5 : 'unset' }}
      transition="all 0.3s ease-in-out"
      position="relative"
      w={parentWidth}
      minW={0}
      flexDir="column"
    >
      {showIcon && (
        <InputLeftElement height="100%" w={size === 'xs' ? 7 : undefined}>
          <Search2Icon
            color={xColor}
            boxSize={size === 'xs' ? '12px' : '14px'}
          />
        </InputLeftElement>
      )}
      <Input
        ref={searchInputRef}
        data-testid={inputTestId}
        value={normalizedSearchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        placeholder={placeholder}
        aria-label={inputAriaLabel}
        aria-keyshortcuts={
          isNavSearch && variant === 'dropdown' ? 'Control+K' : undefined
        }
        size={size as 'xs' | 'sm' | 'md' | 'lg'}
        variant={inputVariant ?? windowInput?.variant}
        css={windowInput?.css}
        onFocus={handleFocus}
        onKeyDown={handleInputKeyDown}
        transition="all 0.3s ease-in-out"
        bgColor={bgColor}
        _placeholder={{ color: color }}
        width={width}
        height={height}
        paddingInlineStart={showIcon ? (size === 'xs' ? 7 : 10) : undefined}
        paddingInlineEnd={
          shouldShowClearButton || shouldShowClose
            ? size === 'xs'
              ? 7
              : 10
            : showShortcut
              ? { sm: 16 }
              : undefined
        }
      />
      {shouldShowClearButton && !onClose && (
        <InputRightElement
          height="100%"
          pr={1}
          pointerEvents="auto"
          w={size === 'xs' ? 7 : undefined}
          display={
            shouldShowMobileClose ? { base: 'none', md: 'flex' } : undefined
          }
        >
          <IconButton
            data-testid={clearButtonTestId}
            aria-label="Clear search"
            size={clearButtonSize}
            variant="ghost"
            css={searchActionStyles}
            minW={size === 'xs' ? 5 : undefined}
            h={size === 'xs' ? 5 : undefined}
            onClick={clearSearch}
          >
            <CloseIcon boxSize={clearIconSize} />
          </IconButton>
        </InputRightElement>
      )}
      {shouldShowClose && (
        <InputRightElement
          height="100%"
          pr={1}
          pointerEvents="auto"
          w={size === 'xs' ? 7 : undefined}
          display={onClose ? 'flex' : { base: 'flex', md: 'none' }}
        >
          <IconButton
            aria-label="Close search"
            size={clearButtonSize}
            variant="ghost"
            css={searchActionStyles}
            minW={size === 'xs' ? 5 : undefined}
            h={size === 'xs' ? 5 : undefined}
            onClick={closeSearch}
          >
            <CloseIcon boxSize={clearIconSize} />
          </IconButton>
        </InputRightElement>
      )}
      {showShortcut && (
        <InputRightElement
          height="100%"
          pr={3}
          display={{ base: 'none', sm: 'flex' }}
        >
          <Text
            fontSize="xs"
            fontWeight="thin"
            whiteSpace="nowrap"
            color={adornmentColor}
          >
            Ctrl + k
          </Text>
        </InputRightElement>
      )}
      {variant === 'dropdown' && isFocused && dropdown()}
    </InputGroup>
  );
};
