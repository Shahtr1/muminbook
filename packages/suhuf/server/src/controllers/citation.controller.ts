import type {
  DocumentCitationAddress,
  DocumentCitation,
  HadithLanguage,
  HadithSection,
} from '@muminbook/core';
import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { getUserId } from '@muminbook/server/requestOwner';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { passageCitationQuery } from '../schemas/citation.schema.js';

export interface CitationProviders {
  resolvePassage: (
    source: string,
    uuid: number,
    includeQuotation?: boolean,
    language?: HadithLanguage
  ) => Promise<
    | {
        citation: DocumentCitation;
        uuid: number;
        title: string;
        quotationText?: string;
        annotationSections?: Partial<Record<HadithSection, string>>;
        relatedAddresses?: DocumentCitationAddress[];
      }
    | undefined
  >;
  findBacklinks: (
    owner: PrimaryId,
    address: DocumentCitationAddress,
    relatedAddresses?: readonly DocumentCitationAddress[]
  ) => Promise<
    { id: string; name: string; blockId: string; excerpt?: string }[]
  >;
}

export function createPassageCitationHandler({
  resolvePassage,
  findBacklinks,
}: CitationProviders) {
  return catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    const { source, uuid, language } = passageCitationQuery.parse(req.query);
    const passage = await resolvePassage(source, uuid, true, language);
    appAssert(passage, NOT_FOUND, 'The cited passage is unavailable');
    const { relatedAddresses, ...resolved } = passage;
    const files = await findBacklinks(
      userId,
      passage.citation.address,
      relatedAddresses
    );
    res.set('Cache-Control', 'private, no-store');
    return res.status(OK).json({
      ...resolved,
      files: files.slice(0, 200),
      matchesTruncated: files.length > 200,
    });
  });
}
