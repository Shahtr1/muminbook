import { randomUUID } from 'node:crypto';
import mongoose, { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { NativeDocument, DocumentNode } from '@muminbook/core';
import { provisionStudyResources } from '../study-resources.service.js';
import {
  getDocument,
  saveDocument,
  getDocumentBacklinks,
} from '../document.service.js';
import ResourceModel from '../../models/resource.model.js';
import { createRootFolder } from '../root-folder.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
const paragraph = (content: DocumentNode[]): NativeDocument => ({
  schemaVersion: 1,
  revision: 0,
  content: {
    type: 'doc',
    content: [{ type: 'paragraph', attrs: { id: randomUUID() }, content }],
  },
});

describe.skipIf(!mongoUri)('study resources', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_study_resources_${randomUUID().replace(/-/g, '')}`,
    });
    await ResourceModel.init();
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it('indexes links between owned files and preserves a changed document on retry', async () => {
    const user = new Types.ObjectId();
    const folder = new Types.ObjectId();
    const first = new Types.ObjectId();
    const second = new Types.ObjectId();
    await createRootFolder(user);
    const draft = paragraph([{ type: 'text', text: 'Study note' }]);
    const link = paragraph([
      {
        type: 'citation',
        attrs: {
          address: { kind: 'document', fileId: String(first) },
          label: 'Study note',
          dir: 'auto',
        },
      },
    ]);
    const files = [
      { id: first, name: 'Study note', draft },
      { id: second, name: 'Reference', draft: link },
    ];
    const verify = async () => true;
    await provisionStudyResources(
      user,
      folder,
      'Calling Upon Allah',
      files,
      verify
    );
    expect(await getDocument(first, user)).toMatchObject({ revision: 1 });
    expect(await getDocumentBacklinks(first, user)).toEqual([
      expect.objectContaining({ id: String(second) }),
    ]);
    const updated = await saveDocument(
      first,
      user,
      {
        ...paragraph([{ type: 'text', text: 'My revised study note' }]),
        revision: 1,
      },
      verify
    );
    await provisionStudyResources(
      user,
      folder,
      'Calling Upon Allah',
      files,
      verify
    );
    expect(await getDocument(first, user)).toEqual(updated);
    expect(await ResourceModel.countDocuments({ userId: user })).toBe(4);
    await expect(getDocument(first, new Types.ObjectId())).rejects.toThrow(
      'Document not found'
    );
  });
});
