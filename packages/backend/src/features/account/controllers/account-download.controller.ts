import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'express';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { listOwnedExplorerData } from '@muminbook/explorer-server';
import {
  getQuranReadingPreferences,
  listOwnedSuhufData,
  listOwnedSuhufAnnotations,
} from '@muminbook/suhuf-server';
import { getDeactivatedAccount } from './account-lifecycle.controller.js';
import { getLifecycleAccount } from '../services/account-lifecycle.service.js';
import type { UserDocument } from '../models/user.model.js';
import { getSadaWindow } from '../../windows/services/sada-window.service.js';
import { defaultAppsDashboard } from '@muminbook/core';
import { listFavouriteBooks } from '../../books/services/book-favourites.service.js';

async function* asJson(items: AsyncIterable<unknown>) {
  yield '[';
  let separator = '';
  for await (const item of items) {
    yield separator + JSON.stringify(item);
    separator = ',';
  }
  yield ']';
}

async function* exportAccountData(user: UserDocument) {
  const {
    firstname,
    lastname,
    email,
    dateOfBirth,
    gender,
    verified,
    createdAt,
  } = user;
  yield `{"profile":${JSON.stringify({ firstname, lastname, email, dateOfBirth, gender, verified, createdAt })},"explorer":`;
  const explorer = listOwnedExplorerData(user._id);
  try {
    yield* asJson(explorer);
  } finally {
    await explorer.close();
  }
  yield ',"suhuf":';
  const suhuf = listOwnedSuhufData(user._id);
  try {
    yield* asJson(suhuf);
  } finally {
    await suhuf.close();
  }
  yield ',"suhufAnnotations":';
  const annotations = listOwnedSuhufAnnotations(user._id);
  try {
    yield* asJson(annotations);
  } finally {
    await annotations.close();
  }
  yield `,"quranReadingPreferences":${JSON.stringify(await getQuranReadingPreferences(user._id))}`;
  yield `,"sadaWindow":${JSON.stringify(await getSadaWindow(user._id))}`;
  yield `,"favouriteBooks":${JSON.stringify(await listFavouriteBooks(user._id))}`;
  yield `,"appsDashboard":${JSON.stringify({ ...defaultAppsDashboard, ...user.appsDashboard })}}`;
}

async function sendExport(res: Response, user: UserDocument) {
  res
    .attachment('muminbook-data.json')
    .set('Cache-Control', 'private, no-store');
  await pipeline(Readable.from(exportAccountData(user)), res);
}

export const downloadAccountHandler = catchErrors(async (req, res) => {
  await sendExport(res, await getLifecycleAccount(req.userId!, 'active'));
});

export const downloadDeactivatedAccountHandler = catchErrors(
  async (req, res) => {
    await sendExport(
      res,
      await getDeactivatedAccount(req.cookies.deactivatedAccount)
    );
  }
);
