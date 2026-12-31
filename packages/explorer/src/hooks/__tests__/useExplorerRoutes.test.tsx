import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ExplorerRoutesProvider } from '../../routing/ExplorerRoutesProvider';
import { useExplorerRoutes } from '../../routing/hooks/useExplorerRoutes';

it('resolves resource routes under a base path supplied by the host', () => {
  const { result } = renderHook(useExplorerRoutes, {
    wrapper: ({ children }) => (
      <ExplorerRoutesProvider basePath="/workspace/files///">
        {children}
      </ExplorerRoutesProvider>
    ),
  });

  const { explorerPath, getResourcePath } = result.current;
  expect(explorerPath()).toBe('/workspace/files');
  expect(explorerPath('my-files/Study%20notes')).toBe(
    '/workspace/files/my-files/Study%20notes'
  );
  expect(getResourcePath('/workspace/files/my-files/Study%20notes///')).toBe(
    'my-files/Study%20notes'
  );
});

it('resolves resource routes when the base path is the root', () => {
  const { result } = renderHook(useExplorerRoutes, {
    wrapper: ({ children }) => (
      <ExplorerRoutesProvider basePath="/">{children}</ExplorerRoutesProvider>
    ),
  });

  const { explorerPath, getResourcePath } = result.current;
  expect(explorerPath()).toBe('/');
  expect(explorerPath('my-files')).toBe('/my-files');
  expect(getResourcePath('/')).toBe('');
  expect(getResourcePath('/my-files')).toBe('my-files');
});
