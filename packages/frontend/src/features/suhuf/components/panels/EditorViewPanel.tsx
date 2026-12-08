import { useColorMode } from '@/app/platform/ColorMode';
import { Editor, loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import { defineMbTheme } from '@/ui/theme/monacoTheme';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });
defineMbTheme(monaco, 'light');
defineMbTheme(monaco, 'dark');

export const EditorViewPanel = ({
  value,
  onValueChange,
}: {
  value?: string;
  onValueChange?: (value: string | undefined) => void;
}) => {
  const { colorMode } = useColorMode();
  const selectedTheme =
    colorMode === 'dark' ? 'mb-theme-dark' : 'mb-theme-light';
  const editorKey = `editor-${selectedTheme}`;

  return (
    <Editor
      key={editorKey}
      height="100%"
      defaultLanguage="plaintext"
      value={value}
      onChange={onValueChange}
      theme={selectedTheme}
      options={{
        wordWrap: 'on',
        fontSize: 14,
        scrollbar: {
          verticalScrollbarSize: 10,
          horizontalScrollbarSize: 10,
        },
      }}
    />
  );
};
