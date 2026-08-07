import _ from 'lodash';
import React from 'react';
import dayjs from 'dayjs';

import { Chip } from '@mui/material';

import type { QueryParams } from '../PayeesListView';

interface CurrentFilters {
  queryParams?: QueryParams;
}

interface FilterChipsProps {
  currentFilters: CurrentFilters;
  updateFilters: (filters: CurrentFilters) => void;
  toolbarRef: React.RefObject<{ clearFilters: () => void }>;
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  currentFilters,
  updateFilters,
  toolbarRef,
}) => {
  const queryParams: QueryParams = currentFilters.queryParams || {};

  return (
    <>
      {(queryParams['q[job_start_date_gteq]'] || queryParams['q[job_start_date_lteq]']) && (
        <Chip
          label={`Start Date: ${
            queryParams['q[job_start_date_gteq]']
              ? dayjs(queryParams['q[job_start_date_gteq]']).format('MM/DD/YYYY')
              : 'Any'
          } - ${
            queryParams['q[job_start_date_lteq]']
              ? dayjs(queryParams['q[job_start_date_lteq]']).format('MM/DD/YYYY')
              : 'Any'
          }`}
          size="small"
          onDelete={() => {
            updateFilters({
              ...currentFilters,
              queryParams: _.omit(queryParams, [
                'q[job_start_date_gteq]',
                'q[job_start_date_lteq]',
              ]),
            });
            toolbarRef.current?.clearFilters();
          }}
          color="primary"
          variant="outlined"
        />
      )}

      {(queryParams['q[job_end_date_gteq]'] || queryParams['q[job_end_date_lteq]']) && (
        <Chip
          label={`Paid To Date: ${
            queryParams['q[job_end_date_gteq]']
              ? dayjs(queryParams['q[job_end_date_gteq]']).format('MM/DD/YYYY')
              : 'Any'
          } - ${
            queryParams['q[job_end_date_lteq]']
              ? dayjs(queryParams['q[job_end_date_lteq]']).format('MM/DD/YYYY')
              : 'Any'
          }`}
          size="small"
          onDelete={() => {
            updateFilters({
              ...currentFilters,
              queryParams: _.omit(queryParams, ['q[job_end_date_gteq]', 'q[job_end_date_lteq]']),
            });
            toolbarRef.current?.clearFilters();
          }}
          color="primary"
          variant="outlined"
        />
      )}

      {Object.entries(queryParams).map(([key, value]) => {
        if (
          key === 'q[job_start_date_gteq]' ||
          key === 'q[job_start_date_lteq]' ||
          key === 'q[job_end_date_gteq]' ||
          key === 'q[job_end_date_lteq]'
        ) {
          return null;
        }

        const columnMap: Record<string, string> = {
          'q[name_eq]': 'Name',
          'q[job_title_category_eq]': 'Union Status',
          'q[job_title_name_eq]': 'Job Title',
          'q[engagement_union_config_department_eq]': 'Department',
          'q[onboarded_eq]': 'Onboard Status',
          'q[email_eq]': 'Email',
        };

        const columnLabel = columnMap[key] || key;

        let displayValue = String(value);

        if (key === 'q[onboarded_eq]') {
          displayValue = value ? 'Onboarded' : 'Not Onboarded';
        }
        if (key === 'q[job_title_category_eq]') {
          switch (value) {
            case 'union':
              displayValue = 'Union';
              break;
            case 'non-union':
              displayValue = 'Non-Union';
              break;
            default:
              displayValue = 'N/A';
          }
        }

        return (
          <Chip
            key={key}
            label={`${columnLabel}: ${displayValue}`}
            size="small"
            onDelete={() => {
              updateFilters({
                ...currentFilters,
                queryParams: _.omit(queryParams, key),
              });
              toolbarRef.current?.clearFilters();
            }}
            color="primary"
            variant="outlined"
          />
        );
      })}
    </>
  );
};
