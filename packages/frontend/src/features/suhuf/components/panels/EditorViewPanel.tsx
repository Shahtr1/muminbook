import { useColorMode } from '@/app/platform/ColorMode';
import { Editor, loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import {
  defineSuhufEditorThemes,
  suhufEditorThemes,
} from '@/features/suhuf/monacoTheme';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });
defineSuhufEditorThemes(monaco);

export const EditorViewPanel = ({
  value,
  onValueChange,
}: {
  value?: string;
  onValueChange?: (value: string | undefined) => void;
}) => {
  const { colorMode } = useColorMode();
  const selectedTheme = suhufEditorThemes[colorMode];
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
