// Generic data-fetching hook for service calls.
//
// Not wired into the existing centralized data flow (that stays in AppRoutes
// to preserve behavior), but available for any page/component that wants to
// fetch its own data declaratively, e.g.:
//
//   const { data, loading, error, refetch } = useFetch(() => getFeed(), []);
import { useCallback, useEffect, useState } from "react";

export function useFetch(fetcher, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
      return result;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    run().catch(() => {});
  }, [enabled, run]);

  return { data, loading, error, refetch: run, setData };
}
