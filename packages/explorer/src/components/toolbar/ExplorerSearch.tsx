import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Box } from '@chakra-ui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const ExplorerSearch = ({
  height,
  placeholder,
  fileView = false,
  onFocusChange,
  fullWidthOnMobile = false,
}: {
  height: string;
  placeholder: string;
  fileView?: boolean;
  onFocusChange?: (focused: boolean) => void;
  fullWidthOnMobile?: boolean;
}) => {
  const { surface } = useSemanticColors();
  const location = useLocation();
  const navigate = useNavigate();
  const latestPath = useRef(location.pathname);
  const [searchValue, setSearchValue] = useState(
    new URLSearchParams(location.search).get('q') || ''
  );

  useEffect(() => {
    latestPath.current = location.pathname;
    setSearchValue(new URLSearchParams(location.search).get('q') || '');
  }, [location.pathname, location.search]);

  const updateSearchQuery = useCallback(
    (query: string) => {
      const currentSearch = window.location.search;
      const params = new URLSearchParams(currentSearch);
      const value = query.trim();
      if (value) {
        params.set('q', value);
      } else {
        params.delete('q');
      }

      const nextSearch = params.toString();
      if (nextSearch === currentSearch.slice(1)) return;
      navigate(
        { pathname: latestPath.current, search: nextSearch },
        { replace: true }
      );
    },
    [navigate]
  );

  return (
    <Box
      minW={0}
      w={
        fileView
          ? { base: 'clamp(106px, 32vw, 210px)', lg: 'min(26%, 350px)' }
          : {
              base: fullWidthOnMobile
                ? 'full'
                : 'clamp(112px, calc(100vw - 200px), 176px)',
              md: '224px',
            }
      }
    >
      <XSearch
        inputTestId="explorer-search-input"
        clearButtonTestId="explorer-search-clear"
        bgColor={fileView ? surface.content : surface.page}
        size="xs"
        height={height}
        placeholder={placeholder}
        value={searchValue}
        onChange={setSearchValue}
        onSearch={updateSearchQuery}
        onSubmit={updateSearchQuery}
        onClear={() => updateSearchQuery('')}
        onFocusChange={onFocusChange}
        closeOnMobile={Boolean(onFocusChange)}
      />
    </Box>
  );
};
