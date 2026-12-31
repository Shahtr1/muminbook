import { deleteAdminAuditForUser } from '@muminbook/admin-server';
import {
  deleteOwnedExplorerData,
  listOwnedExplorerData,
} from '@muminbook/explorer-server';
import {
  deleteOwnedSuhufData,
  getQuranReadingPreferences,
  listOwnedSuhufAnnotations,
  listOwnedSuhufData,
} from '@muminbook/suhuf-server';
import { createAccountDataPurger } from '../features/account/services/account-deletion.service.js';
import type { AccountExportSection } from '../features/account/services/account-export.service.js';
import { listFavouriteBooks } from '../features/books/services/book-favourites.service.js';
import { getSadaWindow } from '../features/windows/services/sada-window.service.js';

export const accountExportSections: readonly AccountExportSection[] = [
  { name: 'explorer', kind: 'rows', read: listOwnedExplorerData },
  { name: 'suhuf', kind: 'rows', read: listOwnedSuhufData },
  { name: 'suhufAnnotations', kind: 'rows', read: listOwnedSuhufAnnotations },
  {
    name: 'quranReadingPreferences',
    kind: 'value',
    read: getQuranReadingPreferences,
  },
  { name: 'sadaWindow', kind: 'value', read: getSadaWindow },
  { name: 'favouriteBooks', kind: 'value', read: listFavouriteBooks },
];

export const purgeAccountData = createAccountDataPurger([
  deleteOwnedExplorerData,
  deleteOwnedSuhufData,
  deleteAdminAuditForUser,
]);
