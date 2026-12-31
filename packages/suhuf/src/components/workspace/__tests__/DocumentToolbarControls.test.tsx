import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DocumentFontDropdown } from '../DocumentFontDropdown';
import { DocumentTextColorPicker } from '../DocumentTextColorPicker';

it('offers the supported fonts in a dropdown', () => {
  const onChange = vi.fn();
  render(
    <DesignProvider>
      <DocumentFontDropdown value={null} onChange={onChange} />
    </DesignProvider>
  );
  const dropdown = screen.getByRole('combobox', { name: 'Font family' });
  expect(dropdown).toHaveValue('');
  fireEvent.change(dropdown, { target: { value: 'Georgia' } });
  expect(onChange).toHaveBeenCalledWith('Georgia');
  fireEvent.change(dropdown, { target: { value: '' } });
  expect(onChange).toHaveBeenLastCalledWith(null);
});

it('selects a named text color from swatches and can restore the default', () => {
  const onChange = vi.fn();
  render(
    <DesignProvider>
      <DocumentTextColorPicker value={null} onChange={onChange} />
    </DesignProvider>
  );
  const defaultSwatch = screen.getByRole('button', {
    name: 'Default text color',
  });
  expect(defaultSwatch).toHaveAttribute('aria-pressed', 'true');
  expect(defaultSwatch.querySelector('svg')).not.toBeNull();
  fireEvent.click(screen.getByLabelText('Blue'));
  expect(onChange).toHaveBeenCalledWith('blue');
  fireEvent.click(defaultSwatch);
  expect(onChange).toHaveBeenLastCalledWith(null);
});

it('checks the selected preset instead of the default square', () => {
  render(
    <DesignProvider>
      <DocumentTextColorPicker value="blue" onChange={vi.fn()} />
    </DesignProvider>
  );
  expect(
    screen.getByRole('button', { name: 'Default text color' })
  ).toHaveAttribute('aria-pressed', 'false');
  const blue = screen.getByRole('button', { name: 'Blue' });
  expect(blue).toHaveAttribute('aria-pressed', 'true');
  expect(blue.querySelector('svg')).not.toBeNull();
});
