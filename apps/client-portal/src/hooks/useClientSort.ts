import { useMemo, useState, useCallback } from 'react';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface UseClientSortOptions<T> {
  data: T[];
  defaultSortKey?: string;
  defaultDirection?: 'asc' | 'desc';
  getSortValue?: (item: T, key: string) => string | number;
}

export function useClientSort<T>({
  data,
  defaultSortKey = '',
  defaultDirection = 'asc',
  getSortValue,
}: UseClientSortOptions<T>) {
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: defaultSortKey,
    direction: defaultDirection,
  });

  const sortedData = useMemo(() => {
    if (!sortConfig.key || !getSortValue) return data;

    const { key, direction } = sortConfig;
    return [...data].sort((a, b) => {
      const aValue = getSortValue(a, key);
      const bValue = getSortValue(b, key);

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return direction === 'asc' ? comparison : -comparison;
      }

      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig, getSortValue]);

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
  }, []);

  return {
    sortedData,
    sortConfig,
    handleSort,
  };
}
