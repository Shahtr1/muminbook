import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { render, screen } from '@testing-library/react';
import { SadaPlaybackProvider } from '../playback/SadaPlaybackProvider';
import { SadaWidget } from '../components/SadaWidget';

function renderWidget(showIdle = false) {
  return render(
    <DesignProvider>
      <SadaPlaybackProvider preview>
        <SadaWidget variant="rail" showIdle={showIdle} />
      </SadaPlaybackProvider>
    </DesignProvider>
  );
}

it('keeps idle widgets hidden unless the caller requests them', () => {
  const { rerender } = renderWidget();
  expect(
    screen.queryByRole('region', { name: 'rail playback widget' })
  ).toBeNull();

  rerender(
    <DesignProvider>
      <SadaPlaybackProvider preview>
        <SadaWidget variant="rail" showIdle />
      </SadaPlaybackProvider>
    </DesignProvider>
  );

  expect(
    screen.getByRole('region', { name: 'rail playback widget' })
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Previous recitation' })
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Next recitation' })
  ).toBeDisabled();
});

it('renders a caller supplied reference in the widget extension', () => {
  render(
    <DesignProvider>
      <SadaPlaybackProvider preview>
        <SadaWidget variant="rail" showIdle>
          <span>2:2</span>
        </SadaWidget>
      </SadaPlaybackProvider>
    </DesignProvider>
  );

  expect(screen.getByText('2:2').parentElement).toHaveClass(
    'sada-widget-extension'
  );
});
