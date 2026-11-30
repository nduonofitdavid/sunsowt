import { useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";

export function useApiResource<T>(path: string | null) {
  const [requestedPath, setRequestedPath] = useState(path);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setRequestedPath(path);
    setData(null);
    setError("");
    setLoading(Boolean(path));
    if (path) {
      api<T>(path, { signal: controller.signal })
        .then((value) => {
          if (!controller.signal.aborted) setData(value);
        })
        .catch((error) => {
          if (!controller.signal.aborted) setError(errorMessage(error));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }
    return () => controller.abort();
  }, [path, attempt]);
  const current = requestedPath === path;
  return {
    data: current ? data : null,
    loading: current ? loading : Boolean(path),
    error: current ? error : "",
    reload: () => setAttempt((value) => value + 1),
  };
}
