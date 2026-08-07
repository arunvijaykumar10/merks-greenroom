import type { Dayjs } from 'dayjs';
import type { MouseEvent } from 'react';
import type { UseSetStateReturn } from 'minimal-shared/hooks';

import dayjs from 'dayjs';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Popover from '@mui/material/Popover';
import MenuItem from '@mui/material/MenuItem';
import InputLabel from '@mui/material/InputLabel';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import { TextField, Autocomplete } from '@mui/material';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';

import { Iconify } from 'src/components/iconify';

import type { QueryParams } from '../PayeesListView';

interface TableFilters {
  name: string;
  payeeType: string;
  unionStatus: string[];
  onboarded: string[];
  startDateFrom: Dayjs | null;
  startDateTo: Dayjs | null;
  paidToDateFrom: Dayjs | null;
  paidToDateTo: Dayjs | null;
  queryParams?: QueryParams;
}

interface FilterRule {
  id: string;
  column: string;
  operator: string;
  value: string;
}

type Props = Readonly<{
  filters: UseSetStateReturn<TableFilters>;
  tableData: Array<{
    name?: string;
    job_title?: { category?: string; name?: string };
    engagement?: { union_config?: { department?: string } };
    onboarded?: boolean;
    email?: string;
    payee_type?: string;
  }>;
  onClearFilter?: { current?: { clearFilters: () => void } | null } | (() => void);
}>;

const FILTER_COLUMNS = [
  { value: 'name', label: 'Name' },
  { value: 'unionStatus', label: 'Union Status' },
  { value: 'jobTitle', label: 'Job Title' },
  { value: 'department', label: 'Department' },
  { value: 'onboarded', label: 'Onboard Status' },
  { value: 'email', label: 'Email' },
  { value: 'startDate', label: 'Start Date' },
  { value: 'paidToDate', label: 'Paid To Date' },
];

export function PayeesTableToolbar({ filters, tableData, onClearFilter }: Props) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [showDateCalendars, setShowDateCalendars] = useState(false);
  const [dateAnchorEl, setDateAnchorEl] = useState<HTMLElement | null>(null);

  const open = Boolean(anchorEl);

  const { state: currentFilters, setState: updateFilters } = filters;

  const initialColumnValues = useMemo(() => {
    const values: Record<string, Set<string>> = {
      name: new Set(),
      unionStatus: new Set(),
      jobTitle: new Set(),
      department: new Set(),
      onboarded: new Set(),
      email: new Set(),
    };

    tableData.forEach((payee) => {
      if (payee.name) values.name.add(payee.name);

      const unionStatus = payee.job_title?.category;
      if (!payee.job_title || unionStatus == null) {
        values.unionStatus.add('N/A');
      } else if (unionStatus.toLowerCase() === 'union') {
        values.unionStatus.add('Union');
      } else {
        values.unionStatus.add('Non-Union');
      }

      values.jobTitle.add(
        payee.job_title?.name ||
          (payee.payee_type
            ? payee.payee_type.charAt(0).toUpperCase() + payee.payee_type.slice(1)
            : 'N/A')
      );
      values.department.add(payee.engagement?.union_config?.department || 'N/A');
      values.onboarded.add(payee.onboarded ? 'Onboarded' : 'Not Onboarded');
      values.email.add(payee.email || 'N/A');
    });

    const sortedValues: Record<string, string[]> = {};
    Object.keys(values).forEach((key) => {
      sortedValues[key] = Array.from(values[key]).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: 'base' })
      );
    });

    return sortedValues;
  }, [tableData]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => setAnchorEl(event.currentTarget);
  const handleClose = () => {
    setAnchorEl(null);
    setShowDateCalendars(false);
    if (filterRules[0]) {
      setFilterRules([{ ...filterRules[0], value: '' }]);
    }
  };

  const buildQueryParams = (column: string, value: string): QueryParams => {
    const params: QueryParams = {};

    switch (column) {
      case 'name':
        params['q[name_eq]'] = value;
        break;
      case 'unionStatus': {
        let jobTitleCategory: string;

        if (value === 'Union') {
          jobTitleCategory = 'union';
        } else if (value === 'Non-Union') {
          jobTitleCategory = 'non-union';
        } else {
          jobTitleCategory = 'null';
        }

        params['q[job_title_category_eq]'] = jobTitleCategory;
        break;
      }
      case 'jobTitle':
        params['q[job_title_name_eq]'] = value;
        break;
      case 'department':
        params['q[engagement_union_config_department_eq]'] = value;
        break;
      case 'onboarded':
        params['q[onboarded_eq]'] = value === 'Onboarded';
        break;
      case 'email':
        params['q[email_eq]'] = value;
        break;
      case 'startDate':
        if (currentFilters.startDateFrom)
          params['q[job_start_date_gteq]'] = currentFilters.startDateFrom.format('YYYY-MM-DD');
        if (currentFilters.startDateTo)
          params['q[job_start_date_lteq]'] = currentFilters.startDateTo.format('YYYY-MM-DD');
        break;
      case 'paidToDate':
        if (currentFilters.paidToDateFrom)
          params['q[job_end_date_gteq]'] = currentFilters.paidToDateFrom.format('YYYY-MM-DD');
        if (currentFilters.paidToDateTo)
          params['q[job_end_date_lteq]'] = currentFilters.paidToDateTo.format('YYYY-MM-DD');
        break;
      default:
        break;
    }

    return params;
  };

  const resetDateFilters = (column?: string) => {
    if (column && column !== 'startDate' && column !== 'paidToDate') {
      setDateRange([null, null]);
      updateFilters({
        ...currentFilters,
        startDateFrom: null,
        startDateTo: null,
        paidToDateFrom: null,
        paidToDateTo: null,
      });
    }
  };

  const updateFilterRule = (updates: Partial<FilterRule>) => {
    const currentRule = filterRules[0] || { id: '1', column: '', operator: 'contains', value: '' };
    const updatedRule = { ...currentRule, ...updates };
    setFilterRules([updatedRule]);

    resetDateFilters(updates.column);

    if (updatedRule.column && updatedRule.value) {
      const queryParams = buildQueryParams(updatedRule.column, updatedRule.value);
      updateFilters({ ...currentFilters, queryParams });
    } else {
      updateFilters({ ...currentFilters, queryParams: {} });
    }
  };

  let dateRangeValue: string;

  if (
    filterRules[0]?.column === 'startDate' &&
    currentFilters.startDateFrom &&
    currentFilters.startDateTo
  ) {
    dateRangeValue = `${currentFilters.startDateFrom.format('MM/DD/YYYY')} - ${currentFilters.startDateTo.format('MM/DD/YYYY')}`;
  } else if (
    filterRules[0]?.column === 'paidToDate' &&
    currentFilters.paidToDateFrom &&
    currentFilters.paidToDateTo
  ) {
    dateRangeValue = `${currentFilters.paidToDateFrom.format('MM/DD/YYYY')} - ${currentFilters.paidToDateTo.format('MM/DD/YYYY')}`;
  } else {
    dateRangeValue = 'Select date range';
  }

  const getColumnOptions = (column: string) => {
    const values = initialColumnValues[column] || [];
    return values.map((value) => ({ value, label: value }));
  };

  const clearFilters = useCallback(() => {
    setFilterRules([]);
    setDateRange([null, null]);
    updateFilters({
      unionStatus: [],
      onboarded: [],
      startDateFrom: null,
      startDateTo: null,
      paidToDateFrom: null,
      paidToDateTo: null,
      queryParams: {},
    });
    if (typeof onClearFilter === 'function') {
      onClearFilter();
    }
  }, [updateFilters, onClearFilter]);

  useEffect(() => {
    if (onClearFilter && typeof onClearFilter === 'object' && 'current' in onClearFilter) {
      onClearFilter.current = { clearFilters };
    }
  }, [onClearFilter, clearFilters]);

  return (
    <>
      <Stack direction="row" spacing={1}>
        <Button
          variant={
            currentFilters.queryParams && Object.keys(currentFilters.queryParams).length > 0
              ? 'contained'
              : 'outlined'
          }
          color="primary"
          onClick={handleClick}
          disableFocusRipple
          startIcon={<Iconify icon="solar:filter-bold" />}
        >
          Filter
        </Button>
      </Stack>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack sx={{ p: 2, width: 500 }}>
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
                  onChange={(e) => updateFilterRule({ column: e.target.value, value: '' })}
                >
                  {FILTER_COLUMNS.map((col) => (
                    <MenuItem key={col.value} value={col.value}>
                      {col.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ flex: 1 }}>
                {filterRules[0]?.column === 'startDate' ||
                filterRules[0]?.column === 'paidToDate' ? (
                  <TextField
                    size="small"
                    fullWidth
                    label="Value"
                    value={dateRangeValue}
                    onClick={(e) => {
                      setDateAnchorEl(e.currentTarget);
                      setShowDateCalendars(true);
                    }}
                    InputProps={{ readOnly: true }}
                  />
                ) : (
                  <Autocomplete
                    disabled={!filterRules[0]?.column}
                    options={getColumnOptions(filterRules[0]?.column || '').map((o) => o.value)}
                    value={filterRules[0]?.value || ''}
                    onChange={(_, value) => {
                      updateFilterRule({ value: value || '' });
                      handleClose();
                    }}
                    renderInput={(params) => (
                      <TextField {...params} label="Value" size="small" variant="outlined" />
                    )}
                  />
                )}
              </FormControl>
            </Stack>
          </Stack>
        </Stack>
      </Popover>
      <Popover
        open={showDateCalendars}
        anchorEl={dateAnchorEl}
        onClose={() => {
          setShowDateCalendars(false);
          setDateAnchorEl(null);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        <Stack direction="row" spacing={1} sx={{ p: 2 }}>
          <DateCalendar
            value={dateRange[0]}
            onChange={(value) => {
              const newRange: [Dayjs | null, Dayjs | null] = [value, dateRange[1]];
              setDateRange(newRange);
            }}
            sx={{ '& .MuiPickersCalendarHeader-root': { fontSize: '0.875rem' } }}
          />
          <DateCalendar
            value={dateRange[1]}
            minDate={dateRange[0] || undefined}
            onChange={(value) => {
              if (!value) return;

              const startDate = dateRange[0] ?? dayjs();

              const newRange: [Dayjs | null, Dayjs | null] = [startDate, value];
              setDateRange(newRange);

              const queryParams: QueryParams = { ...currentFilters.queryParams };

              if (filterRules[0]?.column === 'startDate') {
                queryParams['q[job_start_date_gteq]'] = startDate.format('YYYY-MM-DD');
                queryParams['q[job_start_date_lteq]'] = value.format('YYYY-MM-DD');
                updateFilters({
                  ...currentFilters,
                  startDateFrom: startDate,
                  startDateTo: value,
                  queryParams,
                });
              } else if (filterRules[0]?.column === 'paidToDate') {
                queryParams['q[job_end_date_gteq]'] = startDate.format('YYYY-MM-DD');
                queryParams['q[job_end_date_lteq]'] = value.format('YYYY-MM-DD');
                updateFilters({
                  ...currentFilters,
                  paidToDateFrom: startDate,
                  paidToDateTo: value,
                  queryParams,
                });
              }

              setFilterRules([
                {
                  id: '1',
                  column: filterRules[0]?.column || '',
                  operator: 'contains',
                  value: 'date_range_selected',
                },
              ]);

              setShowDateCalendars(false);
              setDateAnchorEl(null);
              handleClose();
            }}
            sx={{ '& .MuiPickersCalendarHeader-root': { fontSize: '0.875rem' } }}
          />
        </Stack>
      </Popover>
    </>
  );
}
