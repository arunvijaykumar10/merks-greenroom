import { useState } from 'react';

import {
  Box,
  Table,
  Paper,
  Button,
  Tooltip,
  Typography,
  IconButton,
  TableContainer,
} from '@mui/material';

import { useSearchParams } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetPayrollSummaryQuery } from 'src/pages/admin/payroll/api';

import { Iconify } from 'src/components/iconify';
import { HorizontalScrollBar } from 'src/components/scrollbar/HorizontalScrollBar';

import { useZoom, useLayoutHeight } from '../../utils';
import {
  PayrollDetailsSkeleton,
  PayrollDetailsTableBody,
  PayrollDetailsTableHeader,
} from './components';

export const PayrollDetailsSection = () => {
  const searchParams = useSearchParams();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const payrollRunId = Number(searchParams.get('id'));

  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [expandBoxElement, setExpandBoxElement] = useState<HTMLDivElement | null>(null);

  const { zoomIn, zoomOut, resetZoom, isMinZoom, isMaxZoom, zoomPercentage } = useZoom({
    contentSelector: '.payroll-details-table-content',
    minZoom: 1,
    enableKeyboardShortcuts: false,
  });

  const layoutHeight = useLayoutHeight({
    includePayrollSummaryTabs: true,
    includeExpandBox: true,
    expandBoxRef: { current: expandBoxElement },
  });

  const { data: summaryData, isLoading } = useGetPayrollSummaryQuery(
    { companyId: currentCompanyId, payrollRunId },
    { skip: !currentCompanyId || !payrollRunId }
  );

  // Get all line item row IDs
  const getAllLineItemIds = () => {
    if (!summaryData) return [];
    return summaryData.department_totals.flatMap((department) =>
      Object.values(department.payroll_line_items)
        .flat()
        .map((employee) => `${department.category}-${employee.id}`)
    );
  };

  const handleExpandAll = () => {
    const allIds = getAllLineItemIds();
    if (expandedRows.size === allIds.length) {
      setExpandedRows(new Set());
    } else {
      setExpandedRows(new Set(allIds));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  if (isLoading) {
    return <PayrollDetailsSkeleton layoutHeight={layoutHeight} />;
  }

  if (!summaryData) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          No payroll data available
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <HorizontalScrollBar>
        <TableContainer
          className="payroll-details-table-content"
          component={Paper}
          sx={{
            maxHeight: `calc(100vh - ${layoutHeight}px)`,
            overflow: 'auto',
          }}
        >
          <Table
            stickyHeader
            size="small"
            sx={{
              width: '100%',
              '& > thead .MuiTableCell-root, & > tbody > tr:not(.expanded-row):not(.summary-row):not(.department-total-row) .MuiTableCell-root':
                {
                  borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
                  p: 1,
                  fontSize: '0.875rem',
                },
              '& .border-section': {
                borderRight: (theme) => `2px solid ${theme.palette.action.disabled}`,
              },
            }}
          >
            <PayrollDetailsTableHeader />
            <PayrollDetailsTableBody
              data={summaryData}
              expandedRows={expandedRows}
              onToggleExpand={toggleExpand}
            />
          </Table>
        </TableContainer>
      </HorizontalScrollBar>
      <Box
        ref={setExpandBoxElement}
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pt: 1,
          px: 1,
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
          borderRadius: '0 0 8px 8px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            bgcolor: 'action.hover',
            borderRadius: 1,
            p: 0.5,
          }}
        >
          <Tooltip title="Zoom Out (Ctrl/Cmd + Shift + -)" placement="top">
            <Box component="span">
              <IconButton
                onClick={zoomOut}
                disabled={isMinZoom}
                sx={{
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'action.selected' },
                  '&.Mui-disabled': { opacity: 0.3 },
                }}
              >
                <Iconify icon="ooui:zoom-out" width={25} />
              </IconButton>
            </Box>
          </Tooltip>

          <Tooltip title="Reset Zoom (Ctrl/Cmd + 0)" placement="top">
            <Button
              onClick={resetZoom}
              sx={{
                minWidth: 65,
                borderRadius: 1,
                bgcolor: 'background.paper',
                border: (theme) => `1px solid ${theme.palette.divider}`,
                '&:hover': {
                  bgcolor: 'action.hover',
                  borderColor: 'primary.main',
                },
              }}
            >
              <Typography variant="caption" fontWeight={700} color="text.primary">
                {zoomPercentage}%
              </Typography>
            </Button>
          </Tooltip>

          <Tooltip title="Zoom In (Ctrl/Cmd + Shift + +)" placement="top">
            <Box component="span">
              <IconButton
                onClick={zoomIn}
                disabled={isMaxZoom}
                sx={{
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'action.selected' },
                  '&.Mui-disabled': { opacity: 0.3 },
                }}
              >
                <Iconify icon="ooui:zoom-in" width={25} />
              </IconButton>
            </Box>
          </Tooltip>
        </Box>

        <Button
          variant="outlined"
          size="small"
          onClick={handleExpandAll}
          sx={{
            textTransform: 'none',
            borderRadius: '999px',
            borderColor: 'success.main',
            bgcolor: 'success.lighter',
            color: 'success.main',
            '&:hover': {
              bgcolor: 'success.light',
              borderColor: 'success.dark',
            },
          }}
        >
          {expandedRows.size === getAllLineItemIds().length ? 'Collapse All' : 'Expand All'}
        </Button>
      </Box>
    </>
  );
};
