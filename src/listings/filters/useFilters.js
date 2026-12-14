import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { EMPTY_FILTERS, readFilters, writeFilters } from "../../filters";

// Filter state, read from and written to the URL.
export const useFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // The parameters as of the last render can be stale if two changes land
  // before React re-renders, so keep the newest ones in a ref and build
  // each update from that. Otherwise the second change would drop the first.
  const latest = useRef(searchParams);
  useEffect(() => {
    latest.current = searchParams;
  }, [searchParams]);

  const update = (changes, { replace = false } = {}) => {
    const next = writeFilters(latest.current, changes);
    latest.current = next;
    setSearchParams(next, { replace });
  };

  return {
    filters: readFilters(searchParams),
    update,
    clearAll: () => update(EMPTY_FILTERS),
  };
};
