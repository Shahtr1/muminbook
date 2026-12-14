import { chakra, Flex, Image, useBreakpointValue } from '@chakra-ui/react';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import muminbookWordmark from '@/app/icons/logo-with-image.png?inline';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { NavItem } from '@/app/navigation/NavItem';
import { useQueryClient } from '@tanstack/react-query';
import { AUTH } from '@/features/auth/useAuth';
import { useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Search2Icon } from '@muminbook/web/ui/icons/chakraIcons';
import { XDivider } from '@muminbook/web/ui/XDivider';
import { NavMenuItem } from '@/app/navigation/NavMenuItem';
import { NotificationMenu } from '@/app/navigation/menus/NotificationMenu';
import { UserMenu } from '@/app/navigation/menus/UserMenu';
import { FeaturesMenu } from '@/app/navigation/menus/FeaturesMenu';
import { navItems } from '@/app/navigation/navbarData';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { muminbookSearchPlaceholder } from '@/app/brand';

export const Navbar = () => {
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData([AUTH]);
  const location = useLocation();
  const navigate = useNavigate();

  const { border, state, surface } = useSemanticColors();

  const [isFocused, setIsFocused] = useState(false);
  const showSearchShortcut = useBreakpointValue({ base: false, lg: true });

  const activeColor = state.active;
  const defaultColor = state.default;

  return (
    <Flex
      as="header"
      position="fixed"
      h="navbar-height"
      inset={0}
      borderBottom="1px solid"
      borderColor={border.subtle}
      boxShadow="sm"
      bg={surface.elevated}
      justify="center"
      zIndex={9999999999999}
    >
      <Flex
        justify="space-between"
        width="full"
        maxW="x-max-width"
        px={{ base: 2, sm: 5 }}
      >
        <Flex align="center" height="100%" gap={2} flex={1}>
          <MuminbookMark
            fit="fill"
            w={45}
            cursor="pointer"
            display={{ base: isFocused ? 'none' : 'block', md: 'none' }}
            onClick={() => navigate('/')}
          />

          <Image
            fit="fill"
            w={150}
            src={muminbookWordmark}
            alt="Muminbook Logo"
            cursor="pointer"
            display={{ base: 'none', md: 'block' }}
            onClick={() => navigate('/')}
          />
          <Flex
            display={{
              base: isFocused ? 'flex' : 'none',
              md: 'flex',
            }}
            minW={0}
            flex={{ base: '1', md: isFocused ? '1' : '0.5 1 224px' }}
            transition="flex 0.3s ease-in-out"
          >
            <XSearch
              placeholder={muminbookSearchPlaceholder}
              focused={isFocused}
              onFocusChange={setIsFocused}
              variant="dropdown"
              isNavSearch
              showShortcutHint={showSearchShortcut}
              closeOnMobile
            />
          </Flex>
        </Flex>

        <Flex
          h="100%"
          display={{
            base: isFocused ? 'none' : 'flex',
            md: 'flex',
          }}
          align="center"
        >
          <chakra.button
            type="button"
            aria-label="Open search"
            w={{ base: '45px', sm: '65px' }}
            color={defaultColor}
            cursor="pointer"
            display={{ base: 'grid', md: 'none' }}
            placeItems="center"
            _hover={{ color: activeColor }}
            onClick={() => setIsFocused(true)}
          >
            <Search2Icon boxSize="25px" />
          </chakra.button>

          {navItems(user).map((item) => {
            const isActive = location.pathname.startsWith(item.link);

            switch (item?.id) {
              case 'user':
                return (
                  <NavMenuItem
                    key={item.id}
                    item={{ ...item }}
                    active={isActive}
                    MenuComponent={UserMenu}
                    showIcon={true}
                  />
                );
              case 'notifications':
                return (
                  <NavMenuItem
                    key={item.id}
                    item={{ ...item }}
                    active={isActive}
                    MenuComponent={NotificationMenu}
                  />
                );
              case 'features':
                return (
                  <NavMenuItem
                    key={item.id}
                    item={{ ...item }}
                    active={isActive}
                    MenuComponent={FeaturesMenu}
                  />
                );

              default:
                return (
                  <NavItem
                    key={item.id}
                    item={{ ...item, active: isActive }}
                    onClick={() => navigate(item.link)}
                  />
                );
            }
          })}
          <XDivider orientation="vertical" height="100%" />
          <DarkModeToggle variant="navbar" height="100%" />
        </Flex>
      </Flex>
    </Flex>
  );
};
