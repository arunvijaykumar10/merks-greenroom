import { Card } from '@mui/material';

import { EmptyContent } from 'src/components/empty-content';
import { SplashScreen } from 'src/components/loading-screen';
import { TablePaginationCustom } from 'src/components/table';

interface ReportTableWrapperProps {
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: React.ReactNode;
  page: number;
  count: number;
  rowsPerPage: number;
  onPageChange: (event: unknown, newPage: number) => void;
  onRowsPerPageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ReportTableWrapper({
  isLoading,
  isEmpty,
  emptyTitle = 'No data found',
  emptyDescription,
  children,
  page,
  count,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
}: Readonly<ReportTableWrapperProps>) {
  return (
    <Card>
      {(() => {
        if (isLoading) {
          return <SplashScreen />;
        }

        if (isEmpty) {
          return (
            <EmptyContent
              filled
              title={emptyTitle}
              description={emptyDescription}
              sx={{ py: 10 }}
            />
          );
        }

        return (
          <>
            {children}
            <TablePaginationCustom
              page={page}
              count={count}
              rowsPerPage={rowsPerPage}
              onPageChange={onPageChange}
              onRowsPerPageChange={onRowsPerPageChange}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        );
      })()}
    </Card>
  );
}
