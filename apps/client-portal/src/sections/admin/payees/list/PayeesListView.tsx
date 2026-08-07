import type { Dayjs } from 'dayjs';
import type { SyntheticEvent } from 'react';
import type { Payee } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { toast } from 'sonner';
import { varAlpha } from 'minimal-shared/utils';
import { useSetState } from 'minimal-shared/hooks';
import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import { Box, Tab, Card, Tabs, Stack, Button, Container, Typography } from '@mui/material';

import { useTableState } from 'src/hooks';
import companiesApi from 'src/pages/common/companies/api';
import { useDispatch, useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useListPayeesQuery, useExportPayeesPdfMutation } from 'src/pages/admin/payees/api';

import { Label } from 'src/components/label';
import { useCompanyStatusNotifications } from 'src/components/notification';

import { useAuthContext } from 'src/auth/hooks';

import { FilterChips, PayeesTable, PayeesHeader, PayeesFilters } from './components';

export interface QueryParams {
  'q[name_eq]'?: string;
  'q[job_title_category_eq]'?: string;
  'q[job_title_name_eq]'?: string;
  'q[engagement_union_config_department_eq]'?: string;
  'q[onboarded_eq]'?: boolean | string;
  'q[email_eq]'?: string;
  'q[job_start_date_gteq]'?: string;
  'q[job_start_date_lteq]'?: string;
  'q[job_end_date_gteq]'?: string;
  'q[job_end_date_lteq]'?: string;
  [key: string]: string | boolean | undefined;
}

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

const PAYEE_TYPE_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Employee', value: 'employee' },
  { label: 'Loan out', value: 'loanout' },
  { label: 'Vendors', value: 'vendor' },
  { label: 'Contractors', value: 'contractor' },
];

function PayeesListView() {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const toolbarRef = useRef<{ clearFilters: () => void } | null>(null);

  const { currentCompany } = useAuthContext();
  const isCompanyOnboarded = useMemo(() => !!currentCompany?.onboarded, [currentCompany]);

  const [allPayees, setAllPayees] = useState<Payee[]>([]);
  const [selectedPayees, setSelectedPayees] = useState<string[]>([]);

  const isUnionTransitionPending = useMemo(
    () => currentCompany?.union_transition_status === 'pending',
    [currentCompany]
  );

  const isUnionTransitionComplete = useMemo(
    () => currentCompany?.union_transition_status === 'complete',
    [currentCompany]
  );

  const filters = useSetState<TableFilters>({
    name: '',
    payeeType: 'all',
    unionStatus: [],
    onboarded: [],
    startDateFrom: null,
    startDateTo: null,
    paidToDateFrom: null,
    paidToDateTo: null,
    queryParams: {},
  });
  const { state: currentFilters, setState: updateFilters } = filters;

  const {
    page,
    rowsPerPage,
    batchPage,
    sortConfig,
    handlePageChange,
    handleRowsPerPageChange,
    handleSort,
  } = useTableState({
    initialSortKey: 'start_date',
    initialSortDirection: 'desc',
    initialRowsPerPage: 5,
    resetOnDependencies: [currentFilters.payeeType, currentFilters.name],
  });

  const queryParams = useMemo(
    () => ({
      company_id: currentCompanyId || 0,
      page: batchPage,
      limit: rowsPerPage,
      search: currentFilters.name || undefined,
      tab: currentFilters.payeeType === 'all' ? undefined : currentFilters.payeeType,
      sort_by: sortConfig.key,
      sort_direction: sortConfig.direction,
      start_date_from: currentFilters.startDateFrom?.format('YYYY-MM-DD') || undefined,
      start_date_to: currentFilters.startDateTo?.format('YYYY-MM-DD') || undefined,
      paid_to_date_from: currentFilters.paidToDateFrom?.format('YYYY-MM-DD') || undefined,
      paid_to_date_to: currentFilters.paidToDateTo?.format('YYYY-MM-DD') || undefined,
      ...currentFilters.queryParams,
    }),
    [
      currentCompanyId,
      batchPage,
      rowsPerPage,
      currentFilters.name,
      currentFilters.payeeType,
      sortConfig.key,
      sortConfig.direction,
      currentFilters.startDateFrom,
      currentFilters.startDateTo,
      currentFilters.paidToDateFrom,
      currentFilters.paidToDateTo,
      currentFilters.queryParams,
    ]
  );

  const { data: payeesData, isLoading } = useListPayeesQuery(queryParams, {
    skip: !currentCompanyId,
    refetchOnMountOrArgChange: isUnionTransitionPending || isUnionTransitionComplete,
  });

  const totalPayeesCount = useMemo(
    () => payeesData?.pagination?.count || 0,
    [payeesData?.pagination?.count]
  );

  useEffect(() => {
    if (payeesData?.payees) {
      setAllPayees(payeesData.payees);
    }
  }, [payeesData]);

  const handleFilterPayeeType = useCallback(
    (event: SyntheticEvent, newValue: string) => {
      updateFilters({ payeeType: newValue });
    },
    [updateFilters]
  );

  const handleSelectPayee = useCallback((payeeId: string) => {
    setSelectedPayees((prev) =>
      prev.includes(payeeId) ? prev.filter((id) => id !== payeeId) : [...prev, payeeId]
    );
  }, []);

  const handleSelectAllPayees = useCallback((checked: boolean, currentPagePayees: Payee[]) => {
    setSelectedPayees(
      checked ? currentPagePayees.map((payee) => payee.id?.toString()).filter(Boolean) : []
    );
  }, []);

  const [exportPdf] = useExportPayeesPdfMutation();

  const handleExportPdf = useCallback(async () => {
    if (selectedPayees.length === 0) {
      toast.error('Please select payees to export');
      return;
    }

    try {
      for (const payeeId of selectedPayees) {
        const payee = allPayees.find((p) => p.id?.toString() === payeeId);
        const payeeName =
          payee?.name ||
          `${payee?.user_profile?.first_name || ''} ${payee?.user_profile?.last_name || ''}`.trim() ||
          `payee-${payeeId}`;
        const sanitizedName = payeeName
          .split('')
          .filter((c) => /[a-zA-Z0-9\s-_]/.test(c))
          .join('')
          .split(/\s+/)
          .join('_');

        const blob = await exportPdf({ payee_ids: [payeeId] }).unwrap();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${sanitizedName}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      toast.success(`Exported ${selectedPayees.length} payees to PDF`);
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast.error(
        `Failed to export PDF: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }, [selectedPayees, exportPdf, allPayees]);

  const dispatch = useDispatch();

  useCompanyStatusNotifications((notification) => {
    if (notification.company_id === currentCompanyId) {
      dispatch(companiesApi.util.invalidateTags([{ type: 'REVIEW_STATUS', id: currentCompanyId }]));
      dispatch(companiesApi.util.invalidateTags([{ type: 'COMPANIES', id: currentCompanyId }]));
    }
  });

  const tableData = useMemo(
    () =>
      _.map(allPayees, (payee: Payee) => ({
        ...payee,
        name:
          payee.name ||
          `${payee.user_profile?.first_name || ''} ${payee.user_profile?.last_name || ''}`.trim(),
      })),
    [allPayees]
  );

  const tabCounts = useMemo(
    () =>
      payeesData?.pagination?.tab_counts || {
        all: 0,
        employee: 0,
        loanout: 0,
        vendor: 0,
        contractor: 0,
      },
    [payeesData?.pagination?.tab_counts]
  );

  const canReset =
    !!currentFilters.name ||
    !!currentFilters.startDateFrom ||
    !!currentFilters.startDateTo ||
    !!currentFilters.paidToDateFrom ||
    !!currentFilters.paidToDateTo ||
    (!!currentFilters.queryParams && Object.keys(currentFilters.queryParams).length > 0);

  const dataFiltered = useMemo(() => tableData, [tableData]);

  const paginatedData = dataFiltered;

  const handleSearchChange = useCallback(
    (value: string) => {
      updateFilters({ name: value });
    },
    [updateFilters]
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 } }}>
      <PayeesHeader
        isCompanyOnboarded={isCompanyOnboarded}
        selectedCount={selectedPayees.length}
        onExportPdf={handleExportPdf}
        havePayee={totalPayeesCount > 0}
      />

      <Card elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
        <Tabs
          value={currentFilters.payeeType}
          onChange={handleFilterPayeeType}
          sx={[
            (theme) => ({
              px: 2.5,
              boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
            }),
          ]}
        >
          {PAYEE_TYPE_OPTIONS.map((tab) => {
            const tabValue = tab.value;
            return (
              <Tab
                key={tabValue}
                iconPosition="end"
                value={tabValue}
                label={tab.label}
                icon={
                  <Label
                    variant={
                      ((tabValue === 'all' || tabValue === currentFilters.payeeType) && 'filled') ||
                      'soft'
                    }
                    color="default"
                  >
                    {tabCounts[tabValue as keyof typeof tabCounts] || 0}
                  </Label>
                }
              />
            );
          })}
        </Tabs>

        <PayeesFilters
          filters={filters}
          tableData={
            payeesData?.payees
              ? _.map(payeesData.payees, (payee) => ({
                  ...payee,
                  name:
                    payee.name ||
                    `${payee.user_profile?.first_name || ''} ${payee.user_profile?.last_name || ''}`.trim(),
                }))
              : []
          }
          toolbarRef={toolbarRef}
          onSearchChange={handleSearchChange}
        />

        {canReset && (
          <Box sx={{ px: 2.5, pb: 1 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              flexWrap="wrap"
            >
              <Typography variant="body2" fontWeight={600} color="text.secondary">
                Filtered:
              </Typography>

              <FilterChips
                currentFilters={currentFilters}
                updateFilters={updateFilters}
                toolbarRef={toolbarRef}
              />

              <Button
                size="small"
                color="error"
                onClick={() => {
                  updateFilters({
                    name: '',
                    startDateFrom: null,
                    startDateTo: null,
                    paidToDateFrom: null,
                    paidToDateTo: null,
                    queryParams: {},
                  });
                  toolbarRef.current?.clearFilters();
                }}
              >
                Clear All
              </Button>
            </Stack>
          </Box>
        )}
        <PayeesTable
          payees={paginatedData}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={totalPayeesCount}
          sortConfig={sortConfig}
          onSort={handleSort}
          selectedPayees={selectedPayees}
          onSelectPayee={handleSelectPayee}
          onSelectAllPayees={(checked) => handleSelectAllPayees(checked, paginatedData)}
          loading={isLoading}
        />
      </Card>
    </Container>
  );
}

export default PayeesListView;
