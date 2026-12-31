import { expect, it, vi } from 'vitest';
import UserModel from '../models/user.model.js';
import { createAccountExport } from '../services/account-export.service.js';

const user = new UserModel({
  firstname: 'Amina',
  lastname: 'Reader',
  email: 'reader@example.test',
});

function fileRows() {
  return {
    async *[Symbol.asyncIterator]() {
      yield { name: 'Notes' };
      yield { name: 'References' };
    },
    close: vi.fn(async () => {}),
  };
}

it('exports supplied account sections using the current account ID', async () => {
  const rows = fileRows();
  const readFiles = vi.fn(() => rows);
  const readSettings = vi.fn(async () => ({ theme: 'dark' }));
  const exportAccount = createAccountExport([
    { name: 'files', kind: 'rows', read: readFiles },
    { name: 'settings', kind: 'value', read: readSettings },
  ]);
  const chunks: string[] = [];
  for await (const chunk of exportAccount(user)) chunks.push(chunk);
  expect(JSON.parse(chunks.join(''))).toMatchObject({
    profile: { email: 'reader@example.test' },
    files: [{ name: 'Notes' }, { name: 'References' }],
    settings: { theme: 'dark' },
  });
  expect(readFiles).toHaveBeenCalledExactlyOnceWith(user._id);
  expect(readSettings).toHaveBeenCalledExactlyOnceWith(user._id);
  expect(rows.close).toHaveBeenCalledOnce();
});

it('closes the active cursor when an export stops mid-stream', async () => {
  const rows = fileRows();
  const exportAccount = createAccountExport([
    { name: 'files', kind: 'rows', read: () => rows },
  ]);
  const stream = exportAccount(user);
  await stream.next();
  await stream.next();
  expect(await stream.next()).toMatchObject({ value: '[' });
  await stream.return(undefined);
  expect(rows.close).toHaveBeenCalledOnce();
});
