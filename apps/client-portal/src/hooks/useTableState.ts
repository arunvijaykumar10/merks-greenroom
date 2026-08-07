import type { ChangeEvent } from 'react';

import { useMemo, useState, useEffect, useCallback } from 'react';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface UseTableStateOptions {
  initialPage?: number;
  initialRowsPerPage?: number;
  initialSortKey?: string;
  initialSortDirection?: 'asc' | 'desc';
  resetOnDependencies?: unknown[];
}

export function useTableState({
  initialPage = 1,
  initialRowsPerPage = 25,
  initialSortKey = 'name',
  initialSortDirection = 'asc',
  resetOnDependencies = [],
}: UseTableStateOptions = {}) {
  const [page, setPage] = useState(initialPage);
  const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);
  const [batchPage, setBatchPage] = useState(initialPage);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: initialSortKey,
    direction: initialSortDirection,
  });

  // Create stable reference for dependencies
  const deps = useMemo(() => resetOnDependencies, [resetOnDependencies]);

  // Reset pagination when dependencies change
  useEffect(() => {
    setBatchPage(1);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const handlePageChange = useCallback((event: unknown, newPage: number) => {
    const nextPage = newPage + 1;
    setPage(nextPage);
    setBatchPage(nextPage);
  }, []);

  const handleRowsPerPageChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = Number.parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(1);
    setBatchPage(1);
  }, []);

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
  }, []);

  return {
    page,
    rowsPerPage,
    batchPage,
    sortConfig,
    setPage,
    setRowsPerPage,
    setBatchPage,
    setSortConfig,
    handlePageChange,
    handleRowsPerPageChange,
    handleSort,
  };
}
