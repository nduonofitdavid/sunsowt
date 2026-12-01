import { useEffect, useState } from "react";
import { api, ApiError, errorMessage } from "../lib/api";

export function useApiResource<T>(path: string | null) {
  const [result, setResult] = useState<{
    path: string | null;
    attempt: number;
    data: T | null;
    error: string;
    errorStatus: number | null;
  }>({ path: null, attempt: -1, data: null, error: "", errorStatus: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    if (path) {
      api<T>(path, { signal: controller.signal })
        .then((value) => {
          if (!controller.signal.aborted)
            setResult({ path, attempt, data: value, error: "", errorStatus: null });
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setResult({
              path,
              attempt,
              data: null,
              error: errorMessage(error),
              errorStatus: error instanceof ApiError ? error.status : null,
            });
        });
    }
    return () => controller.abort();
  }, [path, attempt]);
  const current = result.path === path && result.attempt === attempt;
  return {
    data: current ? result.data : null,
    loading: Boolean(path) && !current,
    error: current ? result.error : "",
    errorStatus: current ? result.errorStatus : null,
    reload: () => setAttempt((value) => value + 1),
  };
}
