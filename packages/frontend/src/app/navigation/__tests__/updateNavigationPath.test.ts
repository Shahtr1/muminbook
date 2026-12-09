import { describe, it, expect } from 'vitest';
import {
  updateNavigationPath,
  getPreviousNonWindowPath,
} from '../updateNavigationPath';

describe('updateNavigationPath', () => {
  it('should update and track non-suhuf paths correctly', () => {
    // Test basic path update
    updateNavigationPath('/home', false);
    expect(getPreviousNonWindowPath()).toBe('/home');

    // Test path override
    updateNavigationPath('/dashboard', false);
    expect(getPreviousNonWindowPath()).toBe('/dashboard');
  });

  it('should not update previous pathname for suhuf paths', () => {
    updateNavigationPath('/features', false);
    const beforeSuhuf = getPreviousNonWindowPath();

    updateNavigationPath('/suhuf/123', true);
    expect(getPreviousNonWindowPath()).toBe(beforeSuhuf);
  });

  it('should not update previous pathname for nested suhuf paths', () => {
    updateNavigationPath('/library', false);
    const beforeSuhuf = getPreviousNonWindowPath();

    updateNavigationPath('/suhuf/abc/def', true);
    expect(getPreviousNonWindowPath()).toBe(beforeSuhuf);
  });

  it('should handle multiple suhuf navigations while preserving previous path', () => {
    updateNavigationPath('/settings', false);
    const lastNonSuhuf = getPreviousNonWindowPath();

    updateNavigationPath('/suhuf/1', true);
    updateNavigationPath('/suhuf/2', true);
    updateNavigationPath('/suhuf/3', true);

    expect(getPreviousNonWindowPath()).toBe(lastNonSuhuf);
  });

  it('should update when navigating from suhuf to non-suhuf path', () => {
    updateNavigationPath('/suhuf/123', true);
    updateNavigationPath('/admin', false);
    expect(getPreviousNonWindowPath()).toBe('/admin');
  });

  it('should handle root path', () => {
    updateNavigationPath('/', false);
    expect(getPreviousNonWindowPath()).toBe('/');
  });

  it('should handle paths with query parameters', () => {
    updateNavigationPath('/dashboard?tab=overview', false);
    expect(getPreviousNonWindowPath()).toBe('/dashboard?tab=overview');
  });

  it('should handle paths with hash fragments', () => {
    updateNavigationPath('/profile#section', false);
    expect(getPreviousNonWindowPath()).toBe('/profile#section');
  });

  it('uses the supplied window status regardless of the path', () => {
    updateNavigationPath('/about', false);
    expect(getPreviousNonWindowPath()).toBe('/about');

    updateNavigationPath('/another-app/123', true);
    expect(getPreviousNonWindowPath()).toBe('/about');
  });

  it('should maintain previous path after suhuf navigation - idempotent', () => {
    updateNavigationPath('/contact', false);
    updateNavigationPath('/suhuf/456', true);

    expect(getPreviousNonWindowPath()).toBe('/contact');
    expect(getPreviousNonWindowPath()).toBe('/contact'); // Should be idempotent
  });

  it('should handle typical user navigation flow', () => {
    // User navigates to a page
    updateNavigationPath('/mypage', false);
    expect(getPreviousNonWindowPath()).toBe('/mypage');

    // User opens a suhuf window
    updateNavigationPath('/suhuf/window-1', true);
    expect(getPreviousNonWindowPath()).toBe('/mypage');

    // User opens another suhuf window
    updateNavigationPath('/suhuf/window-2', true);
    expect(getPreviousNonWindowPath()).toBe('/mypage');

    // User closes window and goes to another page
    updateNavigationPath('/newpage', false);
    expect(getPreviousNonWindowPath()).toBe('/newpage');
  });

  it('should handle back and forth navigation between pages and suhuf', () => {
    updateNavigationPath('/docs', false);
    expect(getPreviousNonWindowPath()).toBe('/docs');

    updateNavigationPath('/suhuf/doc1', true);
    expect(getPreviousNonWindowPath()).toBe('/docs');

    updateNavigationPath('/docs', false);
    expect(getPreviousNonWindowPath()).toBe('/docs');

    updateNavigationPath('/suhuf/doc2', true);
    expect(getPreviousNonWindowPath()).toBe('/docs');
  });
});
