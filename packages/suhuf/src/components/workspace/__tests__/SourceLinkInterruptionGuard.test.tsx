import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SourceLinkRequest } from '../../../types';
import { SourceLinkInterruptionGuard } from '../SourceLinkInterruptionGuard';

const { useSuhufWorkspaceContext } = vi.hoisted(() => ({
  useSuhufWorkspaceContext: vi.fn(),
}));

vi.mock('../../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext,
}));

vi.mock('@muminbook/web/ui/modals/XModal', () => ({ XModal: () => null }));

describe('SourceLinkInterruptionGuard', () => {
  it('guards reload and handles Escape only while a source is being selected', () => {
    const sourceLink: SourceLinkRequest = {
      file: 'notes',
      direction: 'left',
      text: 'Selected words',
      finish: vi.fn(),
    };
    const finishSourceLink = vi.fn();
    useSuhufWorkspaceContext.mockReturnValue({ sourceLink, finishSourceLink });
    const { rerender } = render(<SourceLinkInterruptionGuard />);

    const reload = () =>
      window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    const escape = () =>
      new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

    expect(reload()).toBe(false);
    const handledEscape = escape();
    handledEscape.preventDefault();
    window.dispatchEvent(handledEscape);
    expect(finishSourceLink).not.toHaveBeenCalled();

    window.dispatchEvent(escape());
    expect(finishSourceLink).toHaveBeenCalledTimes(1);

    useSuhufWorkspaceContext.mockReturnValue({
      sourceLink: undefined,
      finishSourceLink,
    });
    rerender(<SourceLinkInterruptionGuard />);

    expect(reload()).toBe(true);
    window.dispatchEvent(escape());
    expect(finishSourceLink).toHaveBeenCalledTimes(1);
  });
});
