import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import {
  act,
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
import {
  documentCitations,
  type DocumentCitation,
  type DocumentNode,
} from '@muminbook/core';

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

it('repairs a quotation with a related source while retaining its exact provenance and text', async () => {
  const original = {
    address: { source: 'sahih', edition: 'old', kind: 'ayah', passage: '1' },
    label: 'Original source',
  };
  const replacement = {
    address: { ...original.address, edition: 'new' },
    label: 'Current edition',
  };
  const initial: DocumentNode = {
    type: 'doc',
    content: [
      {
        type: 'quotation',
        attrs: { ...original, original: 'Exact original words' },
        content: [
          {
            type: 'paragraph',
            attrs: { id: '23665067-898d-4c96-a49c-345fc60bdfd4' },
            content: [{ type: 'text', text: 'Edited words' }],
          },
        ],
      },
    ],
  };
  const onChange = vi.fn();
  let finish: ((citation?: DocumentCitation) => void) | undefined;
  render(
    <DesignProvider>
      <MemoryRouter>
        <DocumentEditor
          name="Notes"
          content={initial}
          onChange={onChange}
          onCitationOpen={(_address, _rect, repair) =>
            repair?.('The cited source edition has changed.')
          }
          onChooseSource={(_text, complete) => {
            finish = complete;
          }}
        />
      </MemoryRouter>
    </DesignProvider>
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Open source: Original source' })
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Repair reference',
  });
  expect(dialog).toHaveTextContent(
    'The original quotation and its edition will be preserved.'
  );
  expect(
    screen.queryByRole('button', { name: 'Choose Document' })
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Choose book' }));
  expect(finish).toBeDefined();
  act(() => finish?.(replacement));
  await screen.findByRole('button', {
    name: 'Open replacement source: Current edition',
  });
  const saved = onChange.mock.lastCall?.[0] as DocumentNode;
  expect(saved.content?.[0]).toMatchObject({
    attrs: { ...original, original: 'Exact original words', replacement },
    content: [{ content: [{ text: 'Edited words' }] }],
  });
  expect(
    documentCitations(saved).map(({ citation }) => citation.address)
  ).toEqual([original.address, replacement.address]);
});

it('repairs only the activated inline citation while preserving adjacent writing and references', async () => {
  const original = {
    address: { source: 'sahih', edition: 'old', kind: 'ayah', passage: '1' },
    label: 'Original source',
  };
  const replacement = {
    address: { ...original.address, edition: 'new' },
    label: 'Current edition',
  };
  const initial: DocumentNode = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        attrs: { id: '23665067-898d-4c96-a49c-345fc60bdfd4' },
        content: [
          { type: 'text', text: 'My note ' },
          { type: 'citation', attrs: original },
          { type: 'text', text: ' more text ' },
          { type: 'citation', attrs: original },
        ],
      },
    ],
  };
  const onChange = vi.fn();
  let finish: ((citation?: DocumentCitation) => void) | undefined;
  render(
    <DesignProvider>
      <MemoryRouter>
        <DocumentEditor
          name="Notes"
          content={initial}
          onChange={onChange}
          onCitationOpen={(_address, _rect, repair) =>
            repair?.('The cited source edition has changed.')
          }
          onChooseSource={(_text, complete) => {
            finish = complete;
          }}
        />
      </MemoryRouter>
    </DesignProvider>
  );
  const references = await screen.findAllByRole('button', {
    name: 'Original source',
  });
  fireEvent.click(references[1]);
  await screen.findByRole('dialog', { name: 'Repair reference' });
  fireEvent.click(screen.getByRole('button', { name: 'Choose book' }));
  act(() => finish?.());
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(references[1]);
  await screen.findByRole('dialog', { name: 'Repair reference' });
  fireEvent.click(screen.getByRole('button', { name: 'Choose book' }));
  act(() => finish?.(replacement));
  await screen.findByRole('button', { name: 'Current edition' });
  const saved = onChange.mock.lastCall?.[0] as DocumentNode;
  expect(
    documentCitations(saved).map(({ citation }) => citation.address)
  ).toEqual([original.address, replacement.address]);
  expect(
    saved.content?.[0].content
      ?.filter(({ type }) => type === 'text')
      .map(({ text }) => text)
  ).toEqual(['My note ', ' more text ']);
});
