import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Box, Heading, IconButton, Text } from '@chakra-ui/react';
import { LuRotateCcw } from 'react-icons/lu';
import { dashboardGlass } from './dashboardAppearance';
import './dashboard.css';

const gregorianDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' });
const currentTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const hijriDate = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function DashboardGreeting({
  name,
  date,
  onReset,
}: {
  name?: string;
  date: Date;
  onReset?: () => void;
}) {
  return (
    <Box as="header" className="dashboard-greeting" css={dashboardGlass}>
      <Text className="dashboard-calligraphy" lang="ar" dir="rtl">
        السَّلَامُ عَلَيْكُمْ
      </Text>
      <Box className="dashboard-greeting-copy">
        <Text className="dashboard-date">
          {currentTime.format(date)} <span aria-hidden="true">·</span>{' '}
          {gregorianDate.format(date)} <span aria-hidden="true">·</span>{' '}
          {hijriDate.format(date)}
        </Text>
        <Heading as="h1" className="dashboard-welcome">
          As-salamu alaykum
          {name ? (
            <>
              , <bdi>{name}</bdi>
            </>
          ) : (
            ''
          )}
        </Heading>
        <Text className="dashboard-peace">Peace be upon you</Text>
      </Box>
      {onReset && (
        <Tooltip content="Reset dashboard layout">
          <IconButton
            variant="ghost"
            size="sm"
            aria-label="Reset dashboard layout"
            position="absolute"
            bottom="8px"
            right="8px"
            className="dashboard-layout-reset"
            onClick={onReset}
          >
            <LuRotateCcw aria-hidden="true" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}
