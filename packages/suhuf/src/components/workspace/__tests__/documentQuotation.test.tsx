import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocumentEditorPreview } from '../DocumentEditorPreview';
import { DocumentEditor } from '../DocumentEditor';
import type { DocumentNode } from '@muminbook/core';

afterEach(cleanup);
beforeEach(() => {
  Object.defineProperty(Range.prototype, 'getClientRects', {
    configurable: true,
    value: () => ({
      0: new DOMRect(),
      length: 1,
      item: () => new DOMRect(),
    }),
  });
  Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: () => new DOMRect(),
  });
});

it('inserts exact quotation metadata and leaves a writable paragraph after it', async () => {
  const onChange = vi.fn();
  const consumeCitation = vi.fn(() => true);
  const initial: DocumentNode = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        attrs: { id: '23665067-898d-4c96-a49c-345fc60bdfd4' },
        content: [{ type: 'text', text: 'My note' }],
      },
    ],
  };
  const citation = {
    address: {
      source: 'sahih',
      edition: 'edition-1',
      kind: 'ayah',
      passage: '1',
    },
    label: 'Saheeh International · 1:1',
  };
  const request = {
    file: 'a'.repeat(24),
    citation,
    placement: 'end' as const,
    quotation: 'Exact source words.',
  };
  render(
    <DesignProvider>
      <MemoryRouter>
        <DocumentEditor
          name="Notes"
          content={initial}
          onChange={onChange}
          citationRequest={request}
          consumeCitation={consumeCitation}
        />
      </MemoryRouter>
    </DesignProvider>
  );
  expect(await screen.findByText('Exact source words.')).toBeVisible();
  expect(consumeCitation).toHaveBeenCalledOnce();
  const saved = onChange.mock.lastCall?.[0] as DocumentNode;
  expect(saved.content?.[1]).toMatchObject({
    type: 'quotation',
    attrs: { ...citation, dir: 'auto', original: 'Exact source words.' },
  });
  expect(saved.content?.[2]?.type).toBe('paragraph');
});

it('compares an edited quotation and restores its preserved original', async () => {
  render(
    <DesignProvider>
      <MemoryRouter>
        <DocumentEditorPreview />
      </MemoryRouter>
    </DesignProvider>
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edited quotation' })
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Compare quotation',
  });
  expect(dialog).toHaveTextContent('Guidance comes from the source text.');
  expect(dialog).toHaveTextContent('Guidance comes from this source text.');
  expect(dialog).toHaveTextContent('Original wording');
  expect(dialog).toHaveTextContent('Current wording');
  expect(dialog).not.toHaveTextContent('Edition:');
  expect(dialog).not.toHaveTextContent('Saheeh International');
  const resize = screen.getByRole('separator', {
    name: 'Resize quotation comparison',
  });
  fireEvent.keyDown(resize, { key: 'ArrowRight' });
  expect(resize).toHaveAttribute('aria-valuenow', '55');
  fireEvent.click(screen.getByRole('button', { name: 'Restore original' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Edited quotation' })
    ).not.toBeInTheDocument()
  );
  expect(
    screen.getByText('Guidance comes from the source text.')
  ).toBeVisible();
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Document text' }), {
    key: 'z',
    ctrlKey: true,
  });
  expect(
    await screen.findByRole('button', { name: 'Edited quotation' })
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Open source: Saheeh International · 1:1',
    })
  );
  expect(screen.getByRole('status')).toHaveTextContent(
    'Opened the sample citation.'
  );
});
