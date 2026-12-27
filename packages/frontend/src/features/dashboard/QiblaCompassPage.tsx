import { Button, Flex, Heading, IconButton, Stack } from '@chakra-ui/react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { usePrayers } from '@/features/prayers/usePrayers';
import { QiblaCompass } from './DashboardPrayerCards';

export function QiblaCompassPage() {
  const navigate = useNavigate();
  const { state } = usePrayers();
  const location = state?.settings.location;

  return (
    <Stack as="main" maxW="520px" mx="auto" px="4" py="3" gap="5">
      <Flex as="header" align="center" gap="2">
        <IconButton
          aria-label="Back"
          variant="ghost"
          onClick={() => {
            if (window.history.state?.idx > 0) void navigate(-1);
            else void navigate('/', { replace: true });
          }}
        >
          <FiArrowLeft />
        </IconButton>
        <Heading as="h1" size="lg">
          Qibla compass
        </Heading>
      </Flex>
      <QiblaCompass standalone location={location ?? undefined} />
      {state && !location && (
        <Button asChild variant="ghost" alignSelf="center">
          <Link to="/prayers">Set widget location</Link>
        </Button>
      )}
    </Stack>
  );
}
