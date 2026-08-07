import type { SyntheticEvent } from 'react';
import type {
  PayrollThirdParty,
  PayrollListThirdPartiesResponse,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { useSearchParams } from 'src/routes/hooks';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useSelector } from 'src/redux/store';
import { useTableState, useStepperSectionAction } from 'src/hooks';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useListThirdPartiesQuery,
  useUpdateThirdPartyMutation,
  useCreatePayrollSummaryMutation,
  useBulkDeleteThirdPartiesMutation,
  usePopulateUpdatedItemsToPayrollMutation,
} from 'src/pages/admin/payroll/api';

import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';

import { PayrollVendorsTable } from './components';
import { PayrollVendorsSkeleton } from '../components/skeletons';
import { PayrollAddPayeesDialog } from '../components/PayrollAddPayeesDialog';

interface PayrollVendorsSectionProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

interface PayrollVendorsSectionRef {
  openAddDialog: () => void;
  sectionAction: () => Promise<{ success: boolean }>;
}

const createSchema = () =>
  z.object({
    third_parties: z.record(
      z.string(),
      z.object({
        total_pay: z.union([z.string(), z.number()]).refine((val) => _.toNumber(val) > 0, {
          message: 'Total pay is Required and must be greater that 0',
        }),
      })
    ),
  });

export const PayrollVendorsSection = forwardRef<
  PayrollVendorsSectionRef,
  PayrollVendorsSectionProps
>(({ searchValue: externalSearchValue, onSearchChange: externalOnSearchChange }, ref) => {
  const [searchValue, setSearchValue] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [paginatedVendors, setPaginatedVendors] = useState<PayrollThirdParty[]>([]);
  const [vendorsData, setVendorsData] = useState<PayrollListThirdPartiesResponse['data'] | null>(
    null
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loadingRows, setLoadingRows] = useState<Set<number>>(new Set());
  const [openPayeeDialog, setOpenPayeeDialog] = useState<boolean>(false);

  const finalSearchValue = externalSearchValue ?? searchValue;

  const {
    page,
    rowsPerPage,
    batchPage,
    sortConfig,
    handlePageChange,
    handleRowsPerPageChange,
    handleSort,
  } = useTableState({
    resetOnDependencies: [filterType, finalSearchValue],
  });

  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const searchParams = useSearchParams();
  const payrollRunId = _.toNumber(searchParams.get('id')) || 0;

  // Query parameters similar to PayeesListView
  const queryParams = useMemo(
    () => ({
      companyId: currentCompanyId ?? 0,
      payrollRunId,
      page: batchPage,
      limit: rowsPerPage,
      search: finalSearchValue || undefined,
      filter: filterType === 'all' ? undefined : filterType,
      sort_by: sortConfig.key,
      sort_direction: sortConfig.direction,
    }),
    [
      currentCompanyId,
      payrollRunId,
      batchPage,
      rowsPerPage,
      finalSearchValue,
      filterType,
      sortConfig.key,
      sortConfig.direction,
    ]
  );

  const { data: payrollVendorsResponse, isLoading } = useListThirdPartiesQuery(queryParams, {
    skip: !currentCompanyId || !payrollRunId,
  });

  const totalVendorsCount = useMemo(
    () => payrollVendorsResponse?.pagination?.total || 0,
    [payrollVendorsResponse?.pagination?.total]
  );

  const [updateThirdParty] = useUpdateThirdPartyMutation();
  const [populateVendors, { isLoading: isPopulating }] = usePopulateUpdatedItemsToPayrollMutation();
  const [updateSummary, { isLoading: isUpdatingSummary }] = useCreatePayrollSummaryMutation();
  const [bulkDeleteThirdParty] = useBulkDeleteThirdPartiesMutation();

  const classCode = useMemo(() => {
    const endDateRaw = payrollVendorsResponse?.data?.payroll_run?.period_end;
    return endDateRaw ? `w/e ${dayjs(endDateRaw).format('MM/DD/YY')}` : '';
  }, [payrollVendorsResponse]);

  useEffect(() => {
    if (payrollVendorsResponse?.data) {
      const vendorsResponseData = payrollVendorsResponse.data;
      setVendorsData(vendorsResponseData);

      const paginatedThirdParties: PayrollThirdParty[] = [];

      _.forEach(['contractors', 'vendors', 'agents', 'managers', 'child_trusts'], (key) => {
        const items = vendorsResponseData[key as keyof typeof vendorsResponseData] as {
          line_items: PayrollThirdParty[];
        }[];
        if (_.isArray(items) && items.length > 0) {
          _.forEach(items, (categoryData) => {
            if (categoryData.line_items) {
              paginatedThirdParties.push(...categoryData.line_items);
            }
          });
        }
      });

      setPaginatedVendors(paginatedThirdParties);
    }
  }, [payrollVendorsResponse]);

  const schema = useMemo(() => createSchema(), []);

  const defaultValues = useMemo(
    () => ({
      third_parties: _.reduce(
        paginatedVendors,
        (acc, row) => {
          acc[row.payroll_line_item_id.toString()] = {
            total_pay: Number(row.total_pay || 0),
          };
          return acc;
        },
        {} as Record<string, { total_pay: number }>
      ),
    }),
    [paginatedVendors]
  );

  type PayrollVendorFormData = typeof defaultValues;

  const methods = useForm<PayrollVendorFormData>({
    defaultValues,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  });
  const {
    reset,
    formState: { isDirty },
  } = methods;

  useEffect(() => {
    if (!isDirty) {
      reset(defaultValues);
    }
  }, [defaultValues, reset, isDirty]);

  const handleToggleExpand = (id: number) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUpdateAmount = async (vendorId: number, amount: number) => {
    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters for updating amount');
      return;
    }

    const vendor = _.find(paginatedVendors, (v) => v.id === vendorId);
    if (!vendor) return;

    const fieldPath = `third_parties.${vendor.payroll_line_item_id}.total_pay` as const;
    const isFieldValid = await methods.trigger(fieldPath);

    if (!isFieldValid) {
      return;
    }

    setLoadingRows((prev) => new Set(prev).add(vendorId));
    try {
      await updateThirdParty({
        companyId: currentCompanyId,
        payrollRunId,
        id: vendorId,
        payrollThirdParty: {
          amount,
        },
      }).unwrap();
    } catch (error) {
      console.error('Failed to update amount:', error);
    } finally {
      setLoadingRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(vendorId);
        return newSet;
      });
    }
  };

  const handleUpdatePercentage = async (vendorId: number, percentage: number) => {
    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters for updating percentage');
      return;
    }

    setLoadingRows((prev) => new Set(prev).add(vendorId));
    try {
      await updateThirdParty({
        companyId: currentCompanyId,
        payrollRunId,
        id: vendorId,
        payrollThirdParty: {
          percentage,
        },
      }).unwrap();
    } catch (error) {
      console.error('Failed to update percentage:', error);
    } finally {
      setLoadingRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(vendorId);
        return newSet;
      });
    }
  };

  const handleSectionAction = async (): Promise<{ success: boolean }> => {
    const isValid = await methods.trigger();
    if (!currentCompanyId || !payrollRunId || !isValid) return { success: false };

    try {
      await populateVendors({
        companyId: currentCompanyId,
        payrollRunId,
        populateType: 'payroll_third_party',
      }).unwrap();
      await updateSummary({
        companyId: currentCompanyId,
        payrollRunId,
      });
      return { success: true };
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Enter the Total Pay for all payees');
      toast.error(errorMessage);
      return { success: false };
    }
  };

  const handleFilterTypeChange = useCallback((event: SyntheticEvent, newValue: string) => {
    setFilterType(newValue);
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      if (externalOnSearchChange) {
        externalOnSearchChange(value);
      } else {
        setSearchValue(value);
      }
    },
    [externalOnSearchChange]
  );

  const handleSelectRow = useCallback((id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((selectedId) => selectedId !== id) : [...prev, id]
    );
  }, []);

  const handleSelectAllRows = useCallback(
    (checked: boolean, currentPageVendors: PayrollThirdParty[]) => {
      setSelected(
        checked ? currentPageVendors.map((vendor) => vendor.id?.toString()).filter(Boolean) : []
      );
    },
    []
  );

  const handleConfirmDelete = async () => {
    const deletedThirdPartiesId = _.compact(_.map(selected, Number));

    if (deletedThirdPartiesId.length === 0) return;

    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters for delete operation');
      return;
    }

    try {
      await bulkDeleteThirdParty({
        companyId: currentCompanyId,
        payrollRunId,
        thirdPartyIds: deletedThirdPartiesId,
      }).unwrap();
      setSelected([]);
    } catch (error) {
      console.error('Failed to delete third parties:', error);
    }
  };

  // Memoized data transformations
  const tableData = useMemo(() => paginatedVendors, [paginatedVendors]);

  const tabCounts = useMemo(
    () =>
      payrollVendorsResponse?.pagination?.tab_counts || {
        all: 0,
        vendor: 0,
        contractor: 0,
        agent: 0,
        manager: 0,
        child_trust: 0,
      },
    [payrollVendorsResponse?.pagination?.tab_counts]
  );

  useStepperSectionAction('payroll', 'vendors', handleSectionAction);

  useImperativeHandle(ref, () => ({
    openAddDialog: () => setOpenPayeeDialog(true),
    sectionAction: handleSectionAction,
  }));

  if ((isLoading && !payrollVendorsResponse) || isPopulating || isUpdatingSummary) {
    return <PayrollVendorsSkeleton />;
  }

  return (
    <Form methods={methods}>
      <PayrollAddPayeesDialog
        open={openPayeeDialog}
        onClose={() => setOpenPayeeDialog(false)}
        payrollRunId={payrollRunId}
        payeeType="third_parties"
      />
      {!!currentCompanyId && !!payrollRunId && vendorsData && (
        <PayrollVendorsTable
          data={tableData}
          companyId={currentCompanyId}
          payrollRunId={payrollRunId}
          expanded={expanded}
          loadingRows={loadingRows}
          onToggleExpand={handleToggleExpand}
          onUpdateAmount={handleUpdateAmount}
          onUpdatePercentage={handleUpdatePercentage}
          classCode={classCode}
          searchValue={finalSearchValue}
          onSearchChange={handleSearchChange}
          selected={selected}
          onSelectRow={handleSelectRow}
          onSelectAllRows={(checked) => handleSelectAllRows(checked, tableData)}
          onConfirmDelete={handleConfirmDelete}
          pagination={payrollVendorsResponse?.pagination}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          onSort={handleSort}
          sortBy={sortConfig.key}
          sortDirection={sortConfig.direction}
          page={page - 1}
          rowsPerPage={rowsPerPage}
          totalCount={totalVendorsCount}
          tabCounts={tabCounts}
          filterType={filterType}
          onFilterTypeChange={handleFilterTypeChange}
          loading={isLoading}
        />
      )}
    </Form>
  );
});
