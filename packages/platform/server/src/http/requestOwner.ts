import type { Request, RequestHandler } from 'express';
import type { PrimaryId } from '../constants/ids.js';

type ResolveOwner = (request: Request) => Promise<PrimaryId>;

const owners = new WeakMap<Request, ResolveOwner>();

export const withRequestOwner =
  (resolveOwner: ResolveOwner): RequestHandler =>
  (request, _response, next) => {
    owners.set(request, resolveOwner);
    next();
  };

export async function getUserId(request: Request): Promise<PrimaryId> {
  const resolveOwner = owners.get(request);
  if (!resolveOwner)
    throw new Error('No request owner resolver was registered');
  return resolveOwner(request);
}
export type AccountStorageWrite = <T>(
  owner: PrimaryId,
  write: () => Promise<T>
) => Promise<T>;
