import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { ProgressiveImage } from '../ProgressiveImage';

function wrapper({ children }: { children: ReactNode }) {
  return <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>;
}

function mockDecode(
  image: HTMLElement,
  promise: Promise<void>,
  naturalWidth = 0
) {
  const decode = vi.fn(() => promise);
  Object.defineProperties(image, {
    decode: { value: decode },
    naturalWidth: { value: naturalWidth },
  });
  fireEvent.load(image);
  expect(decode).toHaveBeenCalledOnce();
}

it('keeps the image hidden until decoding completes', async () => {
  const decoding = Promise.withResolvers<void>();
  render(<ProgressiveImage src="/book.jpg" alt="Book" loading="lazy" />, {
    wrapper,
  });
  const image = screen.getByRole('img', { name: 'Book' });
  expect(image).toHaveAttribute('loading', 'lazy');
  mockDecode(image, decoding.promise);
  expect(image).toHaveStyle({ opacity: '0' });
  await act(async () => decoding.resolve());
  expect(image).toHaveStyle({ opacity: '1' });
});

it.each([
  { naturalWidth: 0, expectedOpacity: '0' },
  { naturalWidth: 100, expectedOpacity: '1' },
])(
  'handles a rejected decode with intrinsic width $naturalWidth',
  async ({ naturalWidth, expectedOpacity }) => {
    const decoding = Promise.withResolvers<void>();
    render(<ProgressiveImage src="/book.jpg" alt="Book" />, { wrapper });
    const image = screen.getByRole('img', { name: 'Book' });
    mockDecode(image, decoding.promise, naturalWidth);
    await act(async () => decoding.reject(new Error('Decode failed')));
    expect(image).toHaveStyle({ opacity: expectedOpacity });
  }
);

it('ignores a previous image that finishes decoding after a source change', async () => {
  const first = Promise.withResolvers<void>();
  const second = Promise.withResolvers<void>();
  const { rerender } = render(<ProgressiveImage src="/old.jpg" alt="Book" />, {
    wrapper,
  });
  mockDecode(screen.getByRole('img'), first.promise);

  rerender(<ProgressiveImage src="/new.jpg" alt="Book" />);
  const replacement = screen.getByRole('img');
  await act(async () => first.resolve());
  expect(replacement).toHaveAttribute('src', '/new.jpg');
  expect(replacement).toHaveStyle({ opacity: '0' });

  mockDecode(replacement, second.promise);
  await act(async () => second.resolve());
  expect(replacement).toHaveStyle({ opacity: '1' });
});
