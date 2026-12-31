import { defaultAppsDashboard } from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import type { UserDocument } from '../models/user.model.js';

type AccountRows = AsyncIterable<unknown> & { close: () => Promise<void> };

export type AccountExportSection = { name: string } & (
  | { kind: 'rows'; read: (userId: PrimaryId) => AccountRows }
  | { kind: 'value'; read: (userId: PrimaryId) => Promise<unknown> }
);

async function* streamRows(rows: AccountRows) {
  try {
    yield '[';
    let separator = '';
    for await (const row of rows) {
      yield separator + JSON.stringify(row);
      separator = ',';
    }
    yield ']';
  } finally {
    await rows.close();
  }
}

export function createAccountExport(sections: readonly AccountExportSection[]) {
  return async function* exportAccountData(user: UserDocument) {
    const {
      firstname,
      lastname,
      email,
      dateOfBirth,
      gender,
      verified,
      createdAt,
    } = user;
    const profile = {
      firstname,
      lastname,
      email,
      dateOfBirth,
      gender,
      verified,
      createdAt,
    };
    yield `{"profile":${JSON.stringify(profile)}`;

    for (const section of sections) {
      yield `,${JSON.stringify(section.name)}:`;
      if (section.kind === 'rows') yield* streamRows(section.read(user._id));
      else yield JSON.stringify(await section.read(user._id)) ?? 'null';
    }

    yield `,"appsDashboard":${JSON.stringify({ ...defaultAppsDashboard, ...user.appsDashboard })}}`;
  };
}
