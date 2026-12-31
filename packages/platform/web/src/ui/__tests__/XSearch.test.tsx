import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { XSearch } from '../XSearch';
import { AppearanceProvider } from '../theme/appearance/AppearanceProvider';

afterEach(cleanup);

it('reserves Ctrl+K for navbar search before a focused editor handles it', () => {
  const onEditorKeyDown = vi.fn();
  const { unmount } = render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <XSearch
          placeholder="Search Muminbook"
          variant="dropdown"
          isNavSearch
          showShortcutHint={false}
        />
        <XSearch placeholder="Find in file" />
        <textarea
          aria-label="Editor"
          onKeyDown={(event) => {
            event.stopPropagation();
            onEditorKeyDown(event.key);
          }}
        />
      </AppearanceProvider>
    </ChakraProvider>
  );
  const editor = screen.getByRole('textbox', { name: 'Editor' });
  const search = screen.getByPlaceholderText('Search Muminbook');
  editor.focus();
  fireEvent.keyDown(editor, { key: 'K', ctrlKey: true, shiftKey: true });
  expect(editor).toHaveFocus();
  expect(onEditorKeyDown).toHaveBeenCalledOnce();
  expect(fireEvent.keyDown(editor, { key: 'k', ctrlKey: true })).toBe(false);
  expect(search).toHaveFocus();
  expect(onEditorKeyDown).toHaveBeenCalledOnce();

  unmount();
  expect(fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })).toBe(
    true
  );
});

it('offers a close action even with an empty focused mobile search', () => {
  const onClear = vi.fn();
  const onFocusChange = vi.fn();
  render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <XSearch
          placeholder="Search recordings"
          closeOnMobile
          onClear={onClear}
          onFocusChange={onFocusChange}
        />
      </AppearanceProvider>
    </ChakraProvider>
  );
  const search = screen.getByPlaceholderText('Search recordings');
  fireEvent.focus(search);
  const close = screen.getByLabelText('Close search');
  expect(search).toHaveValue('');
  fireEvent.click(close);
  expect(onClear).toHaveBeenCalledOnce();
  expect(onFocusChange).toHaveBeenLastCalledWith(false);
  expect(screen.queryByLabelText('Close search')).not.toBeInTheDocument();
});

it('does not submit an unfinished input-method composition', () => {
  const onSubmit = vi.fn();
  render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <XSearch placeholder="Search titles" onSubmit={onSubmit} />
      </AppearanceProvider>
    </ChakraProvider>
  );
  const input = screen.getByPlaceholderText('Search titles');
  fireEvent.change(input, { target: { value: 'الأنعام' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter', isComposing: false });
  expect(onSubmit).toHaveBeenCalledWith('الأنعام', expect.anything());
});
