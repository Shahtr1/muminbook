import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { Box } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import { Editor, loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import { useEffect, useRef } from 'react';
import { defineSuhufEditorThemes, suhufEditorThemes } from '../../monacoTheme';
import type { SuhufPosition } from '../../types';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });
defineSuhufEditorThemes(monaco);

export const EditorViewPanel = ({
  value,
  onValueChange,
  position,
  onPositionChange,
  readOnly = false,
  fileName,
}: {
  value?: string;
  onValueChange?: (value: string | undefined) => void;
  position?: SuhufPosition;
  onPositionChange?: (position: SuhufPosition) => void;
  readOnly?: boolean;
  fileName?: string;
}) => {
  const { colorMode } = useColorMode();
  const container = useRef<HTMLDivElement>(null);
  const dispose = useRef<() => void>(undefined);
  const plainText = readOnly && fileName?.toLowerCase().endsWith('.txt');
  useEffect(() => () => dispose.current?.(), []);

  const mount: OnMount = (editor) => {
    const element = container.current!;
    let anchor = position;
    let layingOut = false;
    let lastTop = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    function layout() {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height || (width === lastWidth && height === lastHeight))
        return;
      lastWidth = width;
      lastHeight = height;
      layingOut = true;
      editor.layout({ width, height });
      const model = editor.getModel();
      if (anchor && model) {
        const point = model.validatePosition({
          lineNumber: Number(anchor.id) || 1,
          column: anchor.word ?? 1,
        });
        editor.restoreViewState({
          cursorState: [],
          contributionsState: {},
          viewState: {
            firstPosition: point,
            firstPositionDeltaTop: -anchor.offset,
            scrollLeft: editor.getScrollLeft(),
          },
        });
        // The editor can mount before its first paint in a narrow pane.
        editor.render(true);
      }
      lastTop = editor.getScrollTop();
      layingOut = false;
    }
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(element);
    const subscription = editor.onDidScrollChange(
      ({ scrollTopChanged, scrollTop }) => {
        if (
          layingOut ||
          !element.clientHeight ||
          !scrollTopChanged ||
          scrollTop === lastTop
        )
          return;
        const view = editor.saveViewState()?.viewState;
        if (!view) return;
        lastTop = scrollTop;
        anchor = {
          id: String(view.firstPosition.lineNumber),
          word: view.firstPosition.column,
          offset: Math.max(0, -view.firstPositionDeltaTop),
        };
        onPositionChange?.(anchor);
      }
    );
    dispose.current = () => {
      subscription.dispose();
      observer.disconnect();
    };
  };
  return (
    <Box ref={container} flex={1} minW={0} minH={0} overflow="hidden">
      <Editor
        height="100%"
        defaultLanguage="plaintext"
        value={value}
        onChange={onValueChange}
        onMount={mount}
        saveViewState={false}
        loading={<Loader />}
        theme={suhufEditorThemes[colorMode]}
        options={{
          ariaLabel: fileName ?? 'Suhuf editor',
          automaticLayout: false,
          readOnly,
          lineNumbers: plainText ? 'off' : 'on',
          minimap: { enabled: !plainText },
          wordWrap: 'on',
          fontSize: 14,
          scrollbar: {
            verticalScrollbarSize: 10,
            horizontalScrollbarSize: 10,
          },
        }}
      />
    </Box>
  );
};
