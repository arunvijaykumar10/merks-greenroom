import type { Dayjs } from 'dayjs';
import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { FiltersResultProps } from 'src/components/filters-result';

import _ from 'lodash';
import { useCallback } from 'react';

import Chip from '@mui/material/Chip';

import { getStatusColor } from 'src/utils/company-status';
import { fDateRangeShortLabel } from 'src/utils/format-time';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

interface TableFilters {
  name: string;
  status: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

type Props = FiltersResultProps & {
  onResetPage: () => void;
  filters: UseSetStateReturn<TableFilters>;
};

export function CompaniesTableFiltersResult({ filters, totalResults, onResetPage, sx }: Props) {
  const { state: currentFilters, setState: updateFilters, resetState: resetFilters } = filters;

  const handleRemoveKeyword = useCallback(() => {
    onResetPage();
    updateFilters({ ...currentFilters, name: '' });
  }, [onResetPage, updateFilters, currentFilters]);

  const handleRemoveStatus = useCallback(() => {
    onResetPage();
    updateFilters({ ...currentFilters, status: 'all' });
  }, [onResetPage, updateFilters, currentFilters]);

  const handleRemoveDate = useCallback(() => {
    onResetPage();
    updateFilters({ ...currentFilters, startDate: null, endDate: null });
  }, [onResetPage, updateFilters, currentFilters]);

  const handleRemoveStartDate = useCallback(() => {
    onResetPage();
    updateFilters({ ...currentFilters, startDate: null });
  }, [onResetPage, updateFilters, currentFilters]);

  const handleRemoveEndDate = useCallback(() => {
    onResetPage();
    updateFilters({ ...currentFilters, endDate: null });
  }, [onResetPage, updateFilters, currentFilters]);

  const handleReset = useCallback(() => {
    onResetPage();
    resetFilters();
  }, [onResetPage, resetFilters]);

  return (
    <FiltersResult totalResults={totalResults} onReset={handleReset} sx={sx}>
      <FiltersBlock label="Status:" isShow={currentFilters.status !== 'all'}>
        <Chip
          {...chipProps}
          label={_.startCase(currentFilters.status)}
          onDelete={handleRemoveStatus}
          color={getStatusColor(currentFilters.status)}
          sx={{ textTransform: 'capitalize' }}
        />
      </FiltersBlock>

      <FiltersBlock
        label="Start Date:"
        isShow={Boolean(currentFilters.startDate && !currentFilters.endDate)}
      >
        <Chip
          {...chipProps}
          label={currentFilters.startDate?.format('MM/DD/YYYY')}
          onDelete={handleRemoveStartDate}
        />
      </FiltersBlock>

      <FiltersBlock
        label="End Date:"
        isShow={Boolean(currentFilters.endDate && !currentFilters.startDate)}
      >
        <Chip
          {...chipProps}
          label={currentFilters.endDate?.format('MM/DD/YYYY')}
          onDelete={handleRemoveEndDate}
        />
      </FiltersBlock>

      <FiltersBlock
        label="Date Range:"
        isShow={Boolean(currentFilters.startDate && currentFilters.endDate)}
      >
        <Chip
          {...chipProps}
          label={fDateRangeShortLabel(currentFilters.startDate, currentFilters.endDate)}
          onDelete={handleRemoveDate}
        />
      </FiltersBlock>

      <FiltersBlock label="Keyword:" isShow={!!currentFilters.name}>
        <Chip {...chipProps} label={currentFilters.name} onDelete={handleRemoveKeyword} />
      </FiltersBlock>
    </FiltersResult>
  );
}
