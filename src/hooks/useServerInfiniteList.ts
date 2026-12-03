"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type IdRow = { id: number };

/**
 * Accumulates server-paged results for infinite scroll.
 * Resets when `filterKey` changes. `total` must come from the server.
 */
export function useServerInfiniteList<T extends IdRow>(options: {
  pageItems: T[] | undefined;
  total: number | undefined;
  page: number;
  setPage: (page: number | ((prev: number) => number)) => void;
  filterKey: string;
  isFetching: boolean;
}) {
  const { pageItems, total = 0, page, setPage, filterKey, isFetching } =
    options;
  const [rows, setRows] = useState<T[]>([]);
  const filterRef = useRef(filterKey);

  useEffect(() => {
    if (filterRef.current === filterKey) return;
    filterRef.current = filterKey;
    setRows([]);
    setPage(1);
  }, [filterKey, setPage]);

  useEffect(() => {
    if (!pageItems) return;
    setRows((prev) => {
      if (page === 1) return pageItems;
      const seen = new Set(prev.map((r) => r.id));
      return [...prev, ...pageItems.filter((r) => !seen.has(r.id))];
    });
  }, [pageItems, page]);

  const hasMore = rows.length < total;
  const loadMore = useCallback(() => {
    if (isFetching || !hasMore) return;
    setPage((p) => p + 1);
  }, [hasMore, isFetching, setPage]);

  const replaceRow = useCallback((id: number, next: T | null) => {
    setRows((prev) => {
      if (next == null) return prev.filter((r) => r.id !== id);
      const idx = prev.findIndex((r) => r.id === id);
      if (idx < 0) return prev;
      const copy = prev.slice();
      copy[idx] = next;
      return copy;
    });
  }, []);

  return {
    rows,
    total,
    hasMore,
    loadMore,
    replaceRow,
    setRows,
  };
}
