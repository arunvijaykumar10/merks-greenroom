import type { MouseEvent } from 'react';

import _ from 'lodash';
import { useMemo, useState, useEffect, useCallback } from 'react';

const sanitizeText = (text: string): string =>
  _.chain([
    ['&', '&amp;'],
    ['<', '&lt;'],
    ['>', '&gt;'],
    ['"', '&quot;'],
    ["'", '&#x27;'],
  ])
    .reduce((result, [search, replace]) => result.split(search).join(replace), text)
    .value();

const getOptionLabel = (option: string) => _.startCase(sanitizeText(option));

import {
  Stack,
  Button,
  Select,
  Popover,
  MenuItem,
  TextField,
  IconButton,
  InputLabel,
  Typography,
  FormControl,
  Autocomplete,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { Label } from '../label';

interface FilterRule {
  id: string;
  column: string;
  operator: string;
  value: string;
}

interface FilterColumn {
  value: string;
  label: string;
}

interface TableFilterProps<T = unknown> {
  columns: FilterColumn[];
  data: T[];
  onFilterChange: (filters: Record<string, string>) => void;
  onClearFilters: () => void;
  buildQueryParams: (column: string, value: string) => Record<string, string>;
  getColumnValues: (data: T[], column: string) => string[];
  currentFilters?: Record<string, string>;
}

export function TableFilter<T = unknown>({
  columns,
  data,
  onFilterChange,
  onClearFilters,
  buildQueryParams,
  getColumnValues,
  currentFilters = {},
}: Readonly<TableFilterProps<T>>) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);

  useEffect(() => {
    const filterEntries = Object.entries(currentFilters);
    if (filterEntries.length > 0) {
      const [key, value] = filterEntries[0];
      const columnKey = _.chain(['_eq', '_cont'])
        .reduce((result, suffix) => result.split(suffix).join(''), key)
        .value();
      if (
        !filterRules[0] ||
        (filterRules[0]?.column !== columnKey && filterRules[0]?.value !== '')
      ) {
        setFilterRules([{ id: '1', column: columnKey, operator: 'eq', value }]);
      }
    } else if (filterEntries.length === 0 && filterRules.length > 0 && filterRules[0]?.value) {
      setFilterRules([]);
    }
  }, [currentFilters, filterRules]);

  const open = Boolean(anchorEl);

  const columnValues = useMemo(() => {
    const values: Record<string, string[]> = {};
    return columns.reduce((acc, col) => {
      acc[col.value] = getColumnValues(data, col.value).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: 'base' })
      );
      return acc;
    }, values);
  }, [data, columns, getColumnValues]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const updateFilterRule = (updates: Partial<FilterRule>) => {
    const currentRule = filterRules[0] || { id: '1', column: '', operator: 'contains', value: '' };
    const updatedRule = { ...currentRule, ...updates };
    setFilterRules([updatedRule]);

    if (updatedRule.column && updatedRule.value) {
      const queryParams = buildQueryParams(updatedRule.column, updatedRule.value);
      onFilterChange(queryParams);
    }
  };

  const clearFilters = useCallback(() => {
    setFilterRules([]);
    onClearFilters();
    onFilterChange({});
  }, [onFilterChange, onClearFilters]);

  const getColumnOptions = (column: string) => columnValues[column] || [];

  const hasActiveFilters = Boolean(
    Object.keys(currentFilters).length > 0 &&
    filterRules.length > 0 &&
    filterRules[0]?.column &&
    filterRules[0]?.value
  );

  const getActiveFilterDisplay = useCallback(() => {
    if (filterRules.length > 0 && filterRules[0]?.column && filterRules[0]?.value) {
      const column = columns.find((col) => col.value === filterRules[0]?.column);
      const sanitizedValue = sanitizeText(filterRules[0]?.value);
      return `${column?.label}: ${_.startCase(sanitizedValue)}`;
    }

    const filterEntries = Object.entries(currentFilters);
    if (filterEntries.length > 0) {
      const [key, value] = filterEntries[0];
      const columnKey = _.chain(['_eq', '_cont'])
        .reduce((result, suffix) => result.split(suffix).join(''), key)
        .value();
      const column = columns.find((col) => col.value === columnKey);
      const sanitizedValue = sanitizeText(value);
      return `${column?.label || columnKey}: ${_.startCase(sanitizedValue)}`;
    }

    return '';
  }, [filterRules, columns, currentFilters]);

  return (
    <Stack direction="row" spacing={1}>
      <Button
        variant={hasActiveFilters ? 'contained' : 'outlined'}
        color="primary"
        onClick={handleClick}
        startIcon={<Iconify icon="solar:filter-bold" />}
        size="small"
      >
        Filter
      </Button>

      {hasActiveFilters && (
        <>
          <Label>{getActiveFilterDisplay()}</Label>
          <Button size="small" color="error" onClick={clearFilters}>
            Clear Filter
          </Button>
        </>
      )}

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack sx={{ p: 2, width: 400 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <IconButton size="small" onClick={handleClose}>
              <Iconify icon="mingcute:close-line" />
            </IconButton>
            <Typography variant="subtitle2">Filters</Typography>
          </Stack>

          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FormControl size="small" sx={{ flex: 1 }}>
                <InputLabel>Column</InputLabel>
                <Select
                  value={filterRules[0]?.column || ''}
                  label="Column"
                  onChange={(e) => {
                    updateFilterRule({ column: e.target.value, value: '' });
                  }}
                >
                  {columns.map((col) => (
                    <MenuItem key={col.value} value={col.value}>
                      {col.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ flex: 1 }}>
                <Autocomplete
                  disabled={!filterRules[0]?.column}
                  options={getColumnOptions(filterRules[0]?.column || '')}
                  value={filterRules[0]?.value || ''}
                  onChange={(__, value) => {
                    updateFilterRule({ value: value || '' });
                    if (value) {
                      handleClose();
                    }
                  }}
                  getOptionLabel={getOptionLabel}
                  renderInput={(params) => (
                    <TextField {...params} label="Value" size="small" variant="outlined" />
                  )}
                  filterOptions={(options) => options}
                />
              </FormControl>
            </Stack>
          </Stack>
        </Stack>
      </Popover>
    </Stack>
  );
}
