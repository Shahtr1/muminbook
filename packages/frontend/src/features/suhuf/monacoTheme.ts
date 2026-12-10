import type * as Monaco from 'monaco-editor';
import { suhufColors } from './suhufColors';

export const suhufEditorThemes = { light: 'suhuf-light', dark: 'suhuf-dark' };

export function defineSuhufEditorThemes(monaco: typeof Monaco) {
  for (const mode of ['light', 'dark'] as const) {
    const lineNumber = suhufColors.content[mode === 'dark' ? 'light' : 'dark'];
    monaco.editor.defineTheme(suhufEditorThemes[mode], {
      base: mode === 'dark' ? 'vs-dark' : 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': suhufColors.content[mode],
        'editorLineNumber.foreground': lineNumber,
        'editorLineNumber.activeForeground': lineNumber,
        'scrollbarSlider.background': suhufColors.scrollbarThumb[mode],
        'scrollbarSlider.hoverBackground': suhufColors.scrollbarHover[mode],
        'scrollbarSlider.activeBackground': suhufColors.scrollbarActive[mode],
      },
    });
  }
}
