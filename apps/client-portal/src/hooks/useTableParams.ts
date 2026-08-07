import _ from 'lodash';
import { useSearchParams } from 'react-router-dom';
import { useMemo, useState, useEffect, useCallback } from 'react';

interface UseTableParamsOptions {
  defaultLimit?: number;
  defaultSort?: string;
  defaultDirection?: 'asc' | 'desc';
}

export function useTableParams(options: UseTableParamsOptions = {}) {
  const { defaultLimit = 25, defaultSort = '', defaultDirection = 'asc' } = options;
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');

  const queryParams = useMemo(
    () => ({
      page: Number.parseInt(searchParams.get('page') || '1', 10),
      limit: Number.parseInt(searchParams.get('limit') || defaultLimit.toString(), 10),
      search: searchParams.get('search') || undefined,
      sort_by: searchParams.get('sort_by') || defaultSort || undefined,
      sort_direction: searchParams.get('sort_direction') || defaultDirection || undefined,
      status: searchParams.get('status') || undefined,
      ...Object.fromEntries(
        Array.from(searchParams.entries()).filter(([key]) => key.startsWith('q['))
      ),
    }),
    [searchParams, defaultLimit, defaultSort, defaultDirection]
  );

  // Debounced search
  const debouncedSearch = useMemo(
    () =>
      _.debounce((value: string) => {
        const newParams = new URLSearchParams(searchParams);
        if (value) {
          newParams.set('search', value);
        } else {
          newParams.delete('search');
        }
        // Always reset page when search changes (search results may have fewer pages)
        newParams.set('page', '1');
        setSearchParams(newParams);
      }, 500),
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const currentSearch = searchParams.get('search') || '';
    if (searchValue !== currentSearch) {
      debouncedSearch(searchValue);
    }
    return () => debouncedSearch.cancel();
  }, [searchValue, debouncedSearch, searchParams]);

  const onSearchChange = useCallback((value: string) => {
    setSearchValue(value);
  }, []);

  const onStatusChange = useCallback(
    (status: string) => {
      const newParams = new URLSearchParams(searchParams);
      if (status && status !== 'all') {
        newParams.set('status', status);
      } else {
        newParams.delete('status');
      }
      newParams.set('page', '1');
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams]
  );

  const onSort = useCallback(
    (sortBy: string) => {
      const newParams = new URLSearchParams(searchParams);
      const currentSortBy = searchParams.get('sort_by');
      const currentDirection = searchParams.get('sort_direction');

      if (currentSortBy === sortBy && currentDirection === 'desc') {
        newParams.set('sort_direction', 'asc');
      } else {
        newParams.set('sort_direction', 'desc');
      }
      newParams.set('sort_by', sortBy);
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams]
  );

  const onPageChange = useCallback(
    (page: number) => {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('page', (page + 1).toString());
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams]
  );

  const onFilterChange = useCallback(
    (filters: Record<string, string>) => {
      const newParams = new URLSearchParams(searchParams);

      // Remove existing filter params
      Array.from(newParams.keys()).forEach((key) => {
        if (key.startsWith('q[')) {
          newParams.delete(key);
        }
      });

      // Add new filter params
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          newParams.set(key, value);
        }
      });

      newParams.set('page', '1');
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams]
  );

  const onRowsPerPageChange = useCallback(
    (rowsPerPage: number) => {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('limit', rowsPerPage.toString());
      newParams.set('page', '1');
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams]
  );

  return {
    queryParams,
    searchValue,
    searchParams,
    handlers: {
      onSearchChange,
      onStatusChange,
      onSort,
      onPageChange,
      onFilterChange,
      onRowsPerPageChange,
    },
    derived: {
      statusValue: searchParams.get('status') || 'all',
      sortBy: searchParams.get('sort_by') || defaultSort,
      sortDirection: (searchParams.get('sort_direction') || defaultDirection) as 'asc' | 'desc',
      page: queryParams.page - 1,
      rowsPerPage: queryParams.limit,
    },
  };
}
