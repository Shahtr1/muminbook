import { act, cleanup, renderHook } from '@testing-library/react';
import { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, expect, it, vi } from 'vitest';
import { useDocumentLineGuides } from '../useDocumentLineGuides';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('observes and measures only while a Tiptap view is mounted', () => {
  const observe = vi.fn();
  const unobserve = vi.fn();
  const cancelFrame = vi.fn();
  const frame = vi.fn((_callback: FrameRequestCallback) => 1);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = observe;
      unobserve = unobserve;
      disconnect() {}
    }
  );
  vi.stubGlobal('requestAnimationFrame', frame);
  vi.stubGlobal('cancelAnimationFrame', cancelFrame);

  const surface = document.createElement('div');
  const host = surface.appendChild(document.createElement('div'));
  const measure = vi.spyOn(surface, 'getBoundingClientRect');
  const editor = new Editor({ element: null, extensions: [StarterKit] });
  const canvas = { current: surface };

  try {
    const hook = renderHook(() => useDocumentLineGuides(editor, canvas));
    expect(observe).toHaveBeenCalledExactlyOnceWith(surface);
    expect(frame).not.toHaveBeenCalled();

    act(() => editor.mount(host));
    const previousView = editor.view.dom;
    expect(observe).toHaveBeenLastCalledWith(previousView);
    const staleFrame = frame.mock.calls[0][0];
    act(() => editor.unmount());
    expect(unobserve).toHaveBeenCalledWith(previousView);
    expect(cancelFrame).toHaveBeenCalledWith(1);
    act(() => staleFrame(0));
    expect(measure).not.toHaveBeenCalled();

    act(() => editor.mount(host));
    expect(observe).toHaveBeenLastCalledWith(editor.view.dom);
    const currentFrame = frame.mock.calls.at(-1)![0];
    act(() => currentFrame(0));
    expect(measure).toHaveBeenCalledOnce();
    hook.unmount();
  } finally {
    editor.destroy();
  }
});
