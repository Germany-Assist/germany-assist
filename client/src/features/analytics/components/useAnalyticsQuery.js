import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Small data hook shared by every analytics tab. Screens stay independent:
 * each calls its own endpoint with the page's date range.
 */
export function useAnalyticsQuery(fetcher, params = {}) {
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const key = JSON.stringify(params || {});

  useEffect(() => {
    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    Promise.resolve(fetcherRef.current(params))
      .then((data) => {
        if (!cancelled) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (!cancelled) setState({ loading: false, data: null, error });
      });

    return () => {
      cancelled = true;
    };
    // `key` is the serialised params; depending on the object identity would
    // refetch on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const refetch = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, refetch };
}

export default useAnalyticsQuery;
