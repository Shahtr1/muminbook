/// <reference types="vite/client" />

import commentCursor from './comment-cursor.svg?url';
import highlightCursor from './highlight-cursor.svg?url';

export function annotationCursor(tool: 'comment' | 'highlight') {
  const icon = tool === 'highlight' ? highlightCursor : commentCursor;
  return `url("${icon}") 3 21, crosshair`;
}
