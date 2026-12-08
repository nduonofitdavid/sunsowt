import { isPublicEventRead } from "./public-events";

export interface ResourceSnapshot<T> { data: T; updatedAt: number; revision: number }

const resources = new Map<string, ResourceSnapshot<unknown>>();
const requests = new Map<string, Promise<ResourceSnapshot<unknown>>>();
let generation = 0;
let scope = 0;

export const getResourceScope = () => scope;
export const getResourceRevision = () => generation;

export function clearResourceCache(resetSession = false) {
  generation += 1;
  if (resetSession) scope += 1;
  for (const [path, snapshot] of resources) {
    // Published event data is identical for every account. Keep it available
    // when checkout sends a visitor through sign-in, without keeping private data.
    if (resetSession && isPublicEventRead(path)) resources.set(path, { ...snapshot, revision: generation });
    else resources.delete(path);
  }
  requests.clear();
}

export function invalidateResource(path: string) {
  resources.delete(path);
}

export function rememberResource<T>(path: string, data: T, updatedAt: number, sourceScope = scope, sourceRevision = generation) {
  if (sourceScope !== scope || sourceRevision !== generation || !Number.isFinite(updatedAt) || updatedAt > Date.now()) return;
  if ((resources.get(path)?.updatedAt || 0) > updatedAt) return;
  resources.delete(path);
  resources.set(path, { data, updatedAt, revision: sourceRevision });
  if (resources.size > 100) resources.delete(resources.keys().next().value!);
}

export function readResource<T>(path: string, maxAge: number): ResourceSnapshot<T> | undefined {
  const stored = resources.get(path);
  if (stored && maxAge > 0) {
    const age = Date.now() - stored.updatedAt;
    if (age >= 0 && age < maxAge) return stored as ResourceSnapshot<T>;
  }
}

export function requestResource<T>(path: string, load: () => Promise<T>): Promise<ResourceSnapshot<T>> {
  const pending = requests.get(path);
  if (pending) return pending as Promise<ResourceSnapshot<T>>;
  const started = generation;
  const sourceScope = scope;
  const request: Promise<ResourceSnapshot<T>> = load().then((data) => {
    if (sourceScope !== scope) throw new DOMException("The account changed.", "AbortError");
    // Reads which overlapped a successful mutation must return current data to
    // the component as well as the cache. Join a newer read if one exists.
    if (started !== generation) return requestResource(path, load);
    const snapshot = { data, updatedAt: Date.now(), revision: started };
    rememberResource(path, data, snapshot.updatedAt, sourceScope, started);
    return snapshot;
  }).finally(() => {
    if (requests.get(path) === request) requests.delete(path);
  });
  requests.set(path, request);
  return request;
}
