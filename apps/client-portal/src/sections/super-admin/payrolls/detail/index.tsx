import type { PayrollLineItemData } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useState } from 'react';

import { Box, Tab, Card, Tabs, Container } from '@mui/material';

import { useParams, useSearchParams } from 'src/routes/hooks';

import { usePayrollData } from 'src/hooks/usePayrollData';

import {
  useGetPayrollRunQuery,
  useGetPayrollSummaryQuery,
  useCompletePaymentMutation,
  useApprovePayrollRunMutation,
  useOverallPayrollSummaryQuery,
  useCompleteBulkPaymentMutation,
} from 'src/pages/admin/payroll/api';

import { toast } from 'src/components/snackbar';

import { PayrollReviewPaymentBreakdown } from 'src/sections/admin/payroll/run-payroll/payroll-summary/review-payroll-page/components';
import { PayeeHistoryDetailTableView } from 'src/sections/admin/payroll/payroll-history-details/components/PayeeHistoryDetailTableView';

import {
  SuperAdminPayeesTable,
  SuperAdminPayrollDialogs,
  SuperAdminPayrollDetailHeader,
  SuperAdminPayrollDetailStates,
} from './components';

export function SuperAdminPayrollDetailView() {
  const { id: payrollId } = useParams();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('company_id');
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedPayee, setSelectedPayee] = useState<PayrollLineItemData | null>(null);
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);
  const [selectedPayees, setSelectedPayees] = useState<number[]>([]);
  const [selectedPayeesForBulk, setSelectedPayeesForBulk] = useState<number[]>([]);
  const [confirmBulkPaymentOpen, setConfirmBulkPaymentOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);

  const { flattenedLineItems, page, rowsPerPage, setPage, setRowsPerPage } = usePayrollData(
    Number(companyId),
    payrollId
  );

  const [approvePayrollRun, { isLoading: isApproving }] = useApprovePayrollRunMutation();
  const [completePayment, { isLoading: isProcessingPayment }] = useCompletePaymentMutation();
  const [completeBulkPayment] = useCompleteBulkPaymentMutation();

  const handlePageChange = (event: unknown, newPage: number) => {
    setPage(newPage + 1);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(event.target.value, 10);
    if (!Number.isNaN(value) && value > 0) {
      setRowsPerPage(value);
      setPage(1);
    }
  };

  const {
    data: payrollRun,
    isLoading: isLoadingPayroll,
    error: payrollError,
  } = useGetPayrollRunQuery(
    { companyId: Number(companyId), payrollRunId: Number(payrollId) },
    { skip: !companyId || !payrollId }
  );

  const isApproved =
    payrollRun?.status === 'processing' ||
    payrollRun?.status === 'paid' ||
    payrollRun?.status === 'partially_paid';
  const canApprove = payrollRun?.status === 'pending' || payrollRun?.status === 'draft';

  const {
    data: overallSummary,
    isLoading: isLoadingSummary,
    error: summaryError,
  } = useOverallPayrollSummaryQuery(
    { companyId: Number(companyId), payrollRunId: Number(payrollId) },
    { skip: !companyId || !payrollId || isApproved }
  );

  const grandTotals = overallSummary?.data?.overall_summary?.grand_totals;

  const {
    data: payrollSummaryData,
    isLoading: isLoadingPayees,
    error: payeesError,
  } = useGetPayrollSummaryQuery(
    { companyId: Number(companyId), payrollRunId: Number(payrollId) },
    { skip: !companyId || !payrollId || !isApproved }
  );

  const allPayees: PayrollLineItemData[] = _.flatMap(
    payrollSummaryData?.department_totals || [],
    (dept) => _.flatMap(_.values(dept.payroll_line_items))
  ).map((payee) => ({ ...payee, paid: payee.paid ?? false }));

  const isLoading = isLoadingPayroll || isLoadingSummary;
  const hasError = payrollError || summaryError;
  const hasData = payrollRun && (overallSummary || payrollSummaryData);

  const handleApprove = async () => {
    if (!companyId || !payrollId) return;

    try {
      await approvePayrollRun({
        companyId: Number(companyId),
        payrollRunId: Number(payrollId),
      }).unwrap();
      setApproveDialogOpen(false);
      toast.success('Payroll approved successfully!');
    } catch (error) {
      console.error('Failed to approve payroll:', error);
      toast.error('Failed to approve payroll. Please try again.');
    }
  };

  const handleCompletePayment = async (payee: PayrollLineItemData) => {
    if (!companyId || !payrollId) return;

    try {
      await completePayment({
        companyId: Number(companyId),
        payrollRunId: Number(payrollId),
        lineItemId: payee.id,
      }).unwrap();
      toast.success(`Payment completed for ${payee.full_name || payee.company_name}`);
    } catch {
      toast.error('Failed to complete payment');
    }
  };

  const handleCompleteBulkPayment = async (lineItemIds: number[]) => {
    if (!companyId || !payrollId) return;

    try {
      await completeBulkPayment({
        companyId: Number(companyId),
        payrollRunId: Number(payrollId),
        line_item_ids: lineItemIds,
      }).unwrap();
      toast.success(`${lineItemIds.length} payments completed successfully`);
      setSelectedPayees([]);
      setSelectedPayeesForBulk([]);
      setConfirmBulkPaymentOpen(false);
    } catch {
      toast.error('Failed to complete bulk payment');
    }
  };

  const handlePayeeAction = (payee: PayrollLineItemData) => {
    setSelectedPayee(payee);
    setConfirmPaymentOpen(true);
  };

  const handleBulkPaymentAction = (lineItemIds: number[]) => {
    setSelectedPayeesForBulk(lineItemIds);
    setConfirmBulkPaymentOpen(true);
  };

  if (isLoading || hasError || !hasData || !payrollId) {
    return (
      <SuperAdminPayrollDetailStates
        isLoading={isLoading}
        hasError={!!hasError}
        hasData={!!hasData}
      />
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '90vh' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1, bgcolor: 'background.default' }}>
        <Container maxWidth="xl" sx={{ py: 3 }}>
          <SuperAdminPayrollDetailHeader
            payrollId={payrollId}
            payrollRun={payrollRun}
            canApprove={canApprove}
            onApprove={() => setApproveDialogOpen(true)}
            grandTotals={grandTotals}
          />
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ flex: 1, overflow: 'auto', pb: 4 }}>
        <Box>
          {!isApproved && grandTotals && (
            <Card elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
              <Tabs
                value={currentTab}
                onChange={(e, v) => setCurrentTab(v)}
                sx={[
                  (theme) => ({
                    px: 2.5,
                    mb: 2,
                  }),
                ]}
              >
                <Tab label="Payees" />
                <Tab label="Summary" />
              </Tabs>

              {currentTab === 0 && (
                <PayeeHistoryDetailTableView
                  lineItems={flattenedLineItems}
                  page={page}
                  rowsPerPage={rowsPerPage}
                  onPageChange={handlePageChange}
                  onRowsPerPageChange={handleRowsPerPageChange}
                />
              )}

              {currentTab === 1 && (
                <PayrollReviewPaymentBreakdown grandTotals={grandTotals} showCard={false} />
              )}
            </Card>
          )}

          {isApproved && (
            <SuperAdminPayeesTable
              payees={allPayees}
              isLoading={isLoadingPayees}
              hasError={!!payeesError}
              selectedPayees={selectedPayees}
              onSelectPayees={setSelectedPayees}
              onPayeeAction={handlePayeeAction}
              onBulkPaymentAction={handleBulkPaymentAction}
            />
          )}
        </Box>
      </Container>

      <SuperAdminPayrollDialogs
        approveDialogOpen={approveDialogOpen}
        onApproveDialogClose={() => setApproveDialogOpen(false)}
        onApprove={handleApprove}
        isApproving={isApproving}
        confirmPaymentOpen={confirmPaymentOpen}
        onConfirmPaymentClose={() => setConfirmPaymentOpen(false)}
        onConfirmPayment={() => {
          if (selectedPayee) {
            handleCompletePayment(selectedPayee);
            setConfirmPaymentOpen(false);
            setSelectedPayee(null);
          }
        }}
        isProcessingPayment={isProcessingPayment}
        selectedPayee={selectedPayee}
        confirmBulkPaymentOpen={confirmBulkPaymentOpen}
        onConfirmBulkPaymentClose={() => setConfirmBulkPaymentOpen(false)}
        onConfirmBulkPayment={() => handleCompleteBulkPayment(selectedPayeesForBulk)}
        selectedPayeesCount={selectedPayeesForBulk.length}
      />
    </Box>
  );
}
