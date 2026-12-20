import { configureProductLimits } from '@muminbook/core';
import { afterEach, expect, it } from 'vitest';
import {
  renameResourceSchema,
  resourceSchema,
  resourceSearchSchema,
} from '../resource.schema.js';

afterEach(() => configureProductLimits());

it('validates literal, bounded file search queries', () => {
  expect(resourceSearchSchema.parse('  [notes]  ')).toBe('[notes]');
  for (const query of ['', '   ', 'x'.repeat(256), ['notes'], { $ne: '' }]) {
    expect(resourceSearchSchema.safeParse(query).success).toBe(false);
  }
});

it('enforces the configured name limit on API creation and rename even when input controls are bypassed', () => {
  configureProductLimits({ maxResourceNameLength: 16 });
  const name = 'A'.repeat(16);
  const create = {
    name,
    type: 'file',
    fileFormat: 'document',
    path: 'my-files',
  };
  expect(resourceSchema.safeParse(create).success).toBe(true);
  expect(renameResourceSchema.safeParse({ name }).success).toBe(true);
  expect(
    resourceSchema.safeParse({ ...create, name: name + 'B' }).success
  ).toBe(false);
  expect(renameResourceSchema.safeParse({ name: name + 'B' }).success).toBe(
    false
  );
});
