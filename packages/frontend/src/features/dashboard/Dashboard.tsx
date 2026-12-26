import { Box, Button, Image, VisuallyHidden } from '@chakra-ui/react';
import { sadaIdentity, SadaWidget } from '@muminbook/sada';
import { suhufIdentity } from '@muminbook/suhuf';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOpenSada } from '@/app/sada/hooks/useOpenSada';
import { useOpenSuhuf } from '@/app/suhuf/hooks/useOpenSuhuf';
import useAuth from '@/features/auth/useAuth';
import { DashboardGreeting } from './DashboardGreeting';
import { DashboardGrid } from './DashboardGrid';
import { DashboardAppTile, DashboardTile } from './DashboardTile';
import { clearDashboardLayout } from './dashboardLayout';
import { DailyAyahTile } from './DailyAyahTile';
import { DashboardPrayerCards } from './DashboardPrayerCards';
import './dashboard.css';

export function Dashboard() {
  const { surface } = useSemanticColors();
  const { user } = useAuth({ enabled: false });
  const openSada = useOpenSada();
  const openSuhuf = useOpenSuhuf();
  const navigate = useNavigate();
  const [date, setDate] = useState(() => new Date());
  const [resetCount, setResetCount] = useState(0);
  const account = user?._id ?? 'local';
  useEffect(() => {
    const refresh = () => setDate(new Date());
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return (
    <Box as="main" bg={surface.page} className="dashboard-page">
      <Box className="dashboard-shell">
        <DashboardGreeting
          name={user?.firstname?.trim()}
          date={date}
          onReset={() => {
            clearDashboardLayout(account);
            setResetCount((count) => count + 1);
          }}
        />
        <VisuallyHidden role="status" key={resetCount}>
          {resetCount > 0 && 'Dashboard layout reset.'}
        </VisuallyHidden>
        <DashboardPrayerCards date={date}>
          {({ prayer, qibla }) => (
            <DashboardGrid
              key={resetCount}
              account={account}
              cards={{
                prayer,
                qibla,
                ayah: {
                  name: 'Quran and duas',
                  content: <DailyAyahTile date={date} />,
                },
                sada: {
                  name: sadaIdentity.name,
                  content: <DashboardSadaTile onOpen={openSada} />,
                },
                suhuf: {
                  name: suhufIdentity.name,
                  content: (
                    <DashboardAppTile
                      title={suhufIdentity.name}
                      tone="olive"
                      onOpen={openSuhuf}
                    >
                      <suhufIdentity.icon dimensions="100%" />
                    </DashboardAppTile>
                  ),
                },
                files: {
                  name: 'My Files',
                  content: (
                    <DashboardAppTile
                      title="My Files"
                      tone="blue"
                      onOpen={() => void navigate('/library/my-files')}
                    >
                      <FolderSVG dimensions="100%" />
                    </DashboardAppTile>
                  ),
                },
                family: {
                  name: 'Family Tree',
                  content: (
                    <DashboardAppTile
                      title="Family Tree"
                      tone="coral"
                      onOpen={() => void navigate('/features/family-tree')}
                    >
                      <Image
                        src="/images/logos/family-tree.svg"
                        alt=""
                        objectFit="contain"
                      />
                    </DashboardAppTile>
                  ),
                },
              }}
            />
          )}
        </DashboardPrayerCards>
      </Box>
    </Box>
  );
}

export function DashboardSadaTile({ onOpen }: { onOpen: () => void }) {
  const { brand } = useSemanticColors();
  return (
    <DashboardTile tone="plum">
      <Button
        className="dashboard-sada-mark"
        variant="plain"
        aria-label={sadaIdentity.name}
        title={sadaIdentity.name}
        onClick={onOpen}
      >
        <sadaIdentity.icon dimensions="70px" activeColor={brand.primary} />
      </Button>
      <SadaWidget
        variant="vertical"
        showIdle
        appearance={{
          className: 'dashboard-sada-widget',
          palette: {
            accent: 'var(--dashboard-accent)',
            muted: 'var(--dashboard-ink)',
            icon: 'var(--dashboard-ink)',
            iconActive: 'var(--dashboard-accent)',
            content: 'transparent',
            control: 'var(--dashboard-accent)',
            controlText: 'var(--dashboard-fill)',
            focus: 'var(--dashboard-accent)',
          },
        }}
      />
    </DashboardTile>
  );
}
