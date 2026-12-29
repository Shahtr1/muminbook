import {
  Button,
  CloseButton,
  Dialog,
  Heading,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Geolocation } from '@capacitor/geolocation';
import { useQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { isAndroidApp } from '@/app/platform/platform';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { prayerNames, prayerTimeLabel } from '@/features/prayers/prayers';
import { usePrayers } from '@/features/prayers/usePrayers';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { DashboardTile } from './DashboardTile';
import { CompassDial } from './CompassDial';
import { useOpenAndroidQibla } from './hooks/useOpenAndroidQibla';
import { useAndroidCompassHeading } from './hooks/useAndroidCompassHeading';
import { dashboardGlass } from './dashboardAppearance';
import {
  getQiblaDirection,
  headingDifference,
  normalizeBearing,
  type DashboardCoordinates,
} from './dashboardDirection';

type Card = { name: string; content: ReactNode };
type CardsRender = (cards: { prayer: Card; qibla: Card }) => ReactNode;
const bearingFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});
const distanceFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

export function DashboardPrayerCards({
  date,
  children,
}: {
  date: Date;
  children: CardsRender;
}) {
  return isAndroidApp ? (
    <AndroidPrayerCards date={date}>{children}</AndroidPrayerCards>
  ) : (
    <WebPrayerCards date={date}>{children}</WebPrayerCards>
  );
}

function AndroidPrayerCards({
  date,
  children,
}: {
  date: Date;
  children: CardsRender;
}) {
  const prayers = usePrayers();
  const next = prayers.state?.nextPrayer;
  const location = prayers.state?.settings.location;
  return children({
    prayer: {
      name: 'Adhan',
      content: (
        <PrayerCard
          title="Adhan"
          name={next && prayerNames[next.name]}
          time={next && prayerTimeLabel(next.time, location?.zone)}
          minutes={
            next
              ? Math.max(0, Math.ceil((next.time - date.getTime()) / 60_000))
              : undefined
          }
        >
          <Button asChild variant="plain" className="dashboard-pill">
            <Link to="/prayers">
              {location ? 'Prayer alarms' : 'Set prayer location'}
            </Link>
          </Button>
        </PrayerCard>
      ),
    },
    qibla: {
      name: 'Qibla',
      content: <QiblaCompass location={location ?? undefined} />,
    },
  });
}

export function PrayerCard({
  title,
  name,
  time,
  minutes,
  children,
}: {
  title: string;
  name?: string | null;
  time?: string | null;
  minutes?: number;
  children: ReactNode;
}) {
  return (
    <DashboardTile tone="amber">
      <Heading as="h2" className="dashboard-card-title">
        {title}
      </Heading>
      <span className="dashboard-lantern">
        <PrayerLantern dimensions="100%" />
      </span>
      {name && <Text className="dashboard-prayer-name">{name}</Text>}
      {time && (
        <Text className="dashboard-prayer-time">
          {time}
          {minutes !== undefined && (
            <span>
              {' '}
              · {minutes >= 60 ? `${Math.floor(minutes / 60)}h ` : ''}
              {minutes % 60}m
            </span>
          )}
        </Text>
      )}
      <div className="dashboard-prayer-action">{children}</div>
    </DashboardTile>
  );
}

const prayerLabels = [
  ...Object.values(prayerNames).slice(0, 1),
  'Sunrise',
  ...Object.values(prayerNames).slice(1),
  'Sunset',
];

function localDay(date: Date) {
  return `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;
}

async function getWebPrayers(
  coords: DashboardCoordinates,
  date: Date,
  signal: AbortSignal
) {
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    method: '2',
    iso8601: 'true',
  });
  const response = await fetch(
    `https://api.aladhan.com/v1/timings/${localDay(date)}?${params}`,
    { signal }
  );
  if (!response.ok) throw new Error('Prayer times are unavailable');
  const body = await response.json();
  const times = prayerLabels.map((name) => ({
    name,
    time: Date.parse(body?.data?.timings?.[name]),
  }));
  if (times.some(({ time }) => !Number.isFinite(time)))
    throw new Error('Prayer times are incomplete');
  return times.sort((a, b) => a.time - b.time);
}

function WebPrayerCards({
  date,
  children,
}: {
  date: Date;
  children: CardsRender;
}) {
  const [coords, setCoords] = useState<DashboardCoordinates>();
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'pending' | 'error'
  >('idle');
  const locate = useCallback(() => {
    if (!navigator.geolocation) return setLocationStatus('error');
    setLocationStatus('pending');
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        setCoords({
          latitude: position.latitude,
          longitude: position.longitude,
        });
        setLocationStatus('idle');
      },
      () => setLocationStatus('error'),
      { timeout: 10_000, maximumAge: 300_000 }
    );
  }, []);
  useEffect(() => {
    let active = true;
    void navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => {
        if (active && permission.state === 'granted') locate();
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [locate]);
  const today = localDay(date);
  const tomorrow = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1
  );
  const query = useQuery({
    queryKey: ['dashboard-prayers', coords, today],
    enabled: !!coords,
    staleTime: 30 * 60_000,
    queryFn: async ({ signal }) => {
      if (!coords) throw new Error('Location unavailable');
      return Promise.all([
        getWebPrayers(coords, date, signal),
        getWebPrayers(coords, tomorrow, signal),
      ]);
    },
  });
  const next = query.data
    ?.flat()
    .filter(
      ({ name, time }) =>
        name !== 'Sunset' && name !== 'Sunrise' && time > date.getTime()
    )
    .sort((a, b) => a.time - b.time)[0];
  const button = (
    <Button className="dashboard-pill" variant="plain" onClick={locate}>
      {locationStatus === 'error' ? 'Retry location' : 'Use my location'}
    </Button>
  );

  return children({
    prayer: {
      name: 'Next Prayer',
      content: (
        <PrayerCard
          title="Next Prayer"
          name={next?.name}
          time={next && prayerTimeLabel(next.time)}
          minutes={next && Math.ceil((next.time - date.getTime()) / 60_000)}
        >
          {locationStatus === 'pending' || (coords && query.isPending) ? (
            <Loader role="status" aria-label="Loading prayer times" />
          ) : query.isError ? (
            <SomethingWentWrong
              transparent
              onRetry={() => void query.refetch()}
            />
          ) : query.data ? (
            <DashboardDialog
              title="Prayer times"
              trigger={
                <Button className="dashboard-pill" variant="plain">
                  Prayer times
                </Button>
              }
            >
              <PrayerSchedule
                days={query.data}
                nextTime={next?.time}
                date={date}
              />
            </DashboardDialog>
          ) : (
            button
          )}
        </PrayerCard>
      ),
    },
    qibla: {
      name: 'Qibla',
      content: <QiblaCompass location={coords} webLocate={locate} />,
    },
  });
}

type ScheduledPrayer = { name: string; time: number };

function PrayerSchedule({
  days,
  nextTime,
  date,
}: {
  days: [ScheduledPrayer[], ScheduledPrayer[]];
  nextTime?: number;
  date: Date;
}) {
  const [today, tomorrow] = days;
  const sunset = today.find(({ name }) => name === 'Sunset');
  const maghrib = today.find(({ name }) => name === 'Maghrib');
  const sharedSunset = sunset?.time === maghrib?.time;
  const nextTomorrow = tomorrow.find(({ time }) => time === nextTime);
  return (
    <>
      <Text className="dashboard-schedule-date">
        {new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)}
      </Text>
      <dl className="dashboard-schedule">
        {today
          .filter(({ name }) => !sharedSunset || name !== 'Sunset')
          .map(({ name, time }) => (
            <div key={name} data-next-prayer={time === nextTime || undefined}>
              <dt>
                {name}
                {name === 'Maghrib' && sharedSunset && <small>Sunset</small>}
              </dt>
              <dd>
                {time === nextTime && <small>Next</small>}{' '}
                {prayerTimeLabel(time)}
              </dd>
            </div>
          ))}
        {nextTomorrow && (
          <div data-next-prayer="true">
            <dt>
              {nextTomorrow.name}
              <small>Tomorrow</small>
            </dt>
            <dd>
              <small>Next</small> {prayerTimeLabel(nextTomorrow.time)}
            </dd>
          </div>
        )}
      </dl>
    </>
  );
}

function DashboardDialog({
  title,
  trigger,
  onClose,
  children,
}: {
  title: string;
  trigger?: ReactElement;
  onClose?: () => void;
  children: ReactNode;
}) {
  const { surface, border } = useSemanticColors();
  return (
    <Dialog.Root
      open={onClose ? true : undefined}
      onOpenChange={({ open }) => {
        if (!open) onClose?.();
      }}
      placement="center"
      size="sm"
      scrollBehavior="inside"
      lazyMount
      unmountOnExit
    >
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            className="dashboard-dialog"
            bg={surface.content}
            borderWidth="1px"
            borderRadius="24px"
            borderColor={border.subtle}
            w="calc(100% - 24px)"
            css={dashboardGlass}
          >
            <Dialog.Header className="dashboard-dialog-heading">
              <Dialog.Title fontSize="xl" fontWeight="semibold">
                {title}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.CloseTrigger asChild>
              <CloseButton />
            </Dialog.CloseTrigger>
            <Dialog.Body pb="6">{children}</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

export function QiblaCompass({
  location,
  webLocate,
  onClose,
  children,
}: {
  location?: DashboardCoordinates & { label?: string };
  webLocate?: () => void;
  onClose?: () => void;
  children?: ReactNode;
}) {
  const { brand } = useSemanticColors();
  const openAndroidQibla = useOpenAndroidQibla();
  const useDeviceHeading = isAndroidApp && !!onClose;
  const [device, setDevice] = useState<DashboardCoordinates>();
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [useSavedLocation, setUseSavedLocation] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const calibrationId = useId();
  const livePosition = useDeviceHeading
    ? (device ?? (useSavedLocation ? location : undefined))
    : undefined;
  const compass = useAndroidCompassHeading(livePosition);
  const reading = compass && 'reading' in compass ? compass.reading : undefined;
  useEffect(() => {
    if (!useDeviceHeading) return;
    let active = true;
    void Geolocation.checkPermissions()
      .then(async ({ coarseLocation }) => {
        if (!active || coarseLocation !== 'granted') return;
        const coords = await currentCompassLocation();
        if (active) setDevice(coords);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [useDeviceHeading]);
  async function locate() {
    setLocating(true);
    setFailed(false);
    try {
      const permission = await Geolocation.requestPermissions({
        permissions: ['coarseLocation'],
      });
      if (permission.coarseLocation !== 'granted')
        throw new Error('Location unavailable');
      setDevice(await currentCompassLocation());
    } catch {
      setFailed(true);
    } finally {
      setLocating(false);
    }
  }

  const position = device ?? location;
  const direction = position && getQiblaDirection(position);
  const bearing = direction?.bearing;
  const heading = reading?.degrees;
  const turn =
    bearing === undefined || heading === undefined
      ? undefined
      : headingDifference(bearing, heading);
  const status =
    turn === undefined
      ? undefined
      : Math.abs(turn) <= 4
        ? (reading?.accuracy ?? 0) > 8
          ? 'Near Qibla'
          : 'Facing Qibla'
        : `Turn ${turn < 0 ? 'left' : 'right'} ${Math.round(Math.abs(turn))}°`;
  let compassHint: string | undefined;
  if (livePosition && bearing !== undefined && heading === undefined) {
    if (reading?.interference)
      compassHint =
        'Compass readings suggest magnetic interference. Move away from magnets and metal.';
    else if (reading?.calibrate)
      compassHint =
        'Low compass accuracy. Move your phone in a figure eight to calibrate.';
    else if (reading?.level)
      compassHint = 'Hold your phone flat with the screen facing up.';
    else if (compass) compassHint = 'Live compass unavailable.';
  }
  const bearingLabel =
    bearing === undefined
      ? undefined
      : `${normalizeBearing(Math.round(bearing))}° from true north`;
  const bearingDegrees =
    bearing === undefined
      ? undefined
      : `${bearingFormat.format(normalizeBearing(Math.round(bearing * 100) / 100))}°`;
  const distanceKm = direction?.distanceKm;
  const details = (
    <Stack
      className="dashboard-compass-detail"
      align="center"
      gap="2"
      textAlign="center"
    >
      <CompassDial
        bearing={bearing}
        heading={heading}
        live={useDeviceHeading}
      />
      {status && (
        <Text fontSize="lg" fontWeight="bold">
          {status}
        </Text>
      )}
      {bearingDegrees && (
        <Text fontSize="sm">
          <Text
            as="span"
            display={status ? 'inline' : 'block'}
            fontSize={status ? undefined : '3xl'}
            fontWeight={status ? undefined : 'semibold'}
            color={status ? undefined : brand.primary}
            lineHeight={status ? undefined : 'shorter'}
          >
            {bearingDegrees}
          </Text>
          {' from true north'}
          {!device && location?.label && location.label !== 'Device location'
            ? ` · ${location.label}`
            : ''}
        </Text>
      )}
      {position && bearing === undefined && (
        <Text>No unique bearing is available for this location.</Text>
      )}
      {distanceKm !== undefined && (
        <Text fontSize="sm">
          {distanceKm < 1
            ? 'Less than 1 km to the Kaaba'
            : `About ${distanceFormat.format(distanceKm)} km to the Kaaba`}
        </Text>
      )}
      {useDeviceHeading && bearing !== undefined && heading === undefined && (
        <Text fontSize="sm">North-up bearing</Text>
      )}
      {compassHint && <Text role="status">{compassHint}</Text>}
      {heading !== undefined && reading?.accuracy !== undefined && (
        <Text fontSize="sm">
          Estimated heading accuracy ±{Math.max(1, Math.ceil(reading.accuracy))}
          °
        </Text>
      )}
      {failed && <Text>Could not access your current location.</Text>}
      {useDeviceHeading && (
        <Stack align="center" width="full" gap="2" mt="2">
          <Button
            size="sm"
            variant="outline"
            disabled={locating}
            onClick={() => void locate()}
          >
            {locating
              ? 'Finding location…'
              : device
                ? 'Refresh location'
                : 'Use my location'}
          </Button>
          {!device && location && !useSavedLocation && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setUseSavedLocation(true)}
            >
              Use saved prayer location
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-controls={calibrationId}
            aria-expanded={showCalibration}
            onClick={() => setShowCalibration(!showCalibration)}
          >
            Calibrate compass
          </Button>
          <Stack
            id={calibrationId}
            hidden={!showCalibration}
            gap="2"
            fontSize="sm"
          >
            <Text>
              Remove any magnetic case and move away from metal and electronics.
            </Text>
            <Text>
              Move your phone slowly in a figure eight a few times. Then hold it
              flat, screen up, and check the reading.
            </Text>
            {!livePosition && (
              <Text>Choose a location above to check the live compass.</Text>
            )}
            {heading !== undefined && <Text>Compass heading available.</Text>}
            <Button asChild size="sm" variant="ghost" alignSelf="center">
              <a
                href="https://qiblafinder.withgoogle.com/"
                target="_blank"
                rel="noreferrer"
              >
                Open Google Qibla Finder
              </a>
            </Button>
          </Stack>
        </Stack>
      )}
      {!isAndroidApp && !position && (
        <Button mt="3" variant="outline" onClick={webLocate}>
          Use my location
        </Button>
      )}
      {children}
    </Stack>
  );
  if (onClose)
    return (
      <DashboardDialog title="Qibla compass" onClose={onClose}>
        {details}
      </DashboardDialog>
    );

  const trigger = (
    <Button
      className="dashboard-compass-trigger"
      aria-label="Compass"
      variant="plain"
      data-dashboard-drag-surface=""
      onClick={isAndroidApp ? openAndroidQibla : undefined}
    >
      <CompassDial bearing={bearing} />
    </Button>
  );

  return (
    <DashboardTile tone="blue">
      <Heading as="h2" className="dashboard-card-title">
        Qibla
      </Heading>
      <div className="dashboard-qibla-body">
        {isAndroidApp ? (
          trigger
        ) : (
          <DashboardDialog title="Qibla compass" trigger={trigger}>
            {details}
          </DashboardDialog>
        )}
        <Text className="dashboard-qibla-status">
          {status ?? bearingLabel ?? 'Find direction'}
        </Text>
      </div>
    </DashboardTile>
  );
}

async function currentCompassLocation() {
  const { coords } = await Geolocation.getCurrentPosition({
    enableHighAccuracy: false,
    timeout: 15_000,
    maximumAge: 60_000,
  });
  return { latitude: coords.latitude, longitude: coords.longitude };
}
