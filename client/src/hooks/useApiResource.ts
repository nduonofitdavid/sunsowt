import { useEffect, useState } from "react";
import { api, ApiError, errorMessage } from "../lib/api";
import { getResourceRevision, getResourceScope, invalidateResource, readResource, requestResource } from "../lib/resource-cache";

export function useApiResource<T>(path: string | null, { maxAge = 0 }: { maxAge?: number } = {}) {
  const scope = getResourceScope();
  const [result, setResult] = useState<{
    path: string | null;
    attempt: number;
    scope: number;
    data: T | null;
    updatedAt: number;
    revision: number;
    error: string;
    errorStatus: number | null;
  }>({ path: null, attempt: -1, scope: -1, data: null, updatedAt: 0, revision: -1, error: "", errorStatus: null });
  
  const [attempt, setAttempt] = useState(0);
  const cached = path ? readResource<T>(path, maxAge) : undefined;
  useEffect(() => {
    let active = true;
    if (path) {
      // Share an in-flight read across consumers and StrictMode remounts. Only
      // explicitly opted-in views reuse completed responses.
      const stored = readResource<T>(path, maxAge);
      const request = stored ? Promise.resolve(stored) : requestResource(path, () => api<T>(path));
      request
        .then(({ data, updatedAt, revision }) => {
          if (!active || scope !== getResourceScope()) return;
          if (revision !== getResourceRevision()) {
            setAttempt((value) => value + 1);
            return;
          }
          setResult({ path, attempt, scope, data, updatedAt, revision, error: "", errorStatus: null });
        })
        .catch((error) => {
          if (active && scope === getResourceScope())
            setResult({
              path, attempt, scope, data: null, updatedAt: 0, revision: getResourceRevision(),
              error: errorMessage(error),
              errorStatus: error instanceof ApiError ? error.status : null,
            });
        });
    }
    return () => { active = false; };
  }, [path, attempt, scope, maxAge]);
  const current = result.path === path && result.attempt === attempt && result.scope === scope;
  return {
    data: current ? result.data : cached?.data ?? null,
    updatedAt: current ? result.updatedAt : cached?.updatedAt ?? 0,
    revision: current ? result.revision : cached?.revision ?? getResourceRevision(),
    scope,
    loading: Boolean(path) && !current && !cached,
    error: current ? result.error : "",
    errorStatus: current ? result.errorStatus : null,
    reload: () => {
      if (path) invalidateResource(path);
      setAttempt((value) => value + 1);
    },
  };
}
