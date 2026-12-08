import { useColorModeValue } from '@/app/platform/ColorMode';
import { XSearch } from '@/ui/XSearch';
import { Box } from '@chakra-ui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const ExplorerSearch = ({
  height,
  placeholder,
}: {
  height: string;
  placeholder: string;
}) => {
  const bgColor = useColorModeValue('bg.light', 'bg.dark');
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
      w={{
        base: 'clamp(112px, calc(100vw - 200px), 176px)',
        md: '224px',
      }}
    >
      <XSearch
        inputTestId="explorer-search-input"
        clearButtonTestId="explorer-search-clear"
        bgColor={bgColor}
        size="xs"
        height={height}
        placeholder={placeholder}
        value={searchValue}
        onChange={setSearchValue}
        onSearch={updateSearchQuery}
        onSubmit={updateSearchQuery}
        onClear={() => updateSearchQuery('')}
      />
    </Box>
  );
};
