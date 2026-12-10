import { Box, Flex, Image, Spinner } from '@chakra-ui/react';
import { useContext } from 'react';
import { WindowAppearanceContext } from './theme/WindowAppearanceContext';
export const Loader = ({ height = '100%', width = '100%', ...rest }) => {
  const appearance = useContext(WindowAppearanceContext);
  const LoadingIcon = appearance?.loadingIcon;
  return (
    <Flex
      w={width}
      h={height}
      justify="center"
      align="center"
      position="relative"
      {...rest}
    >
      <Spinner
        size="xl"
        w="50px"
        h="50px"
        borderWidth="1px"
        animationDuration="0.6s"
        color="brand.500"
      />

      <Box
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -50%)"
      >
        {LoadingIcon && !appearance?.loadingLogoSrc ? (
          <LoadingIcon dimensions="26px" />
        ) : (
          <Image
            fit="fill"
            src={appearance?.loadingLogoSrc ?? '/images/logos/logo-image.png'}
            alt="Logo"
            boxSize="30px"
          />
        )}
      </Box>
    </Flex>
  );
};
