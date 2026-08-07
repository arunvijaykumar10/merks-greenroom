import type { ReactNode } from 'react';

import _ from 'lodash';
import { useMemo } from 'react';

import { LoadingButton } from '@mui/lab';
import { Box, Tab, Tabs, Card, Button, CardContent } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface TabLayoutProps {
  tabs: Array<{ key: string; label: string }>;
  currentTab: number;
  onTabChange: (event: any, newValue: number) => void | Promise<void>;
  showTabs?: boolean;
  children: ReactNode;
  onGoBack: () => void;
  onNext?: () => void | Promise<void>;
  onPrevious?: () => void | Promise<void>;
  canGoNext?: boolean;
  canGoPrevious?: boolean;
  isLastTab?: boolean;
  isRepresentativeDialog?: boolean;
  payeeId?: number;
  isMovingTab?: boolean;
}
export const TabLayout = ({
  tabs,
  currentTab,
  onTabChange,
  showTabs = true,
  onGoBack,
  onNext,
  onPrevious,
  canGoNext = true,
  canGoPrevious = true,
  isLastTab = false,
  isRepresentativeDialog = false,
  isMovingTab = false,
  payeeId,
  children,
}: TabLayoutProps) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);

  return (
    <Box sx={{ mx: 4 }}>
      {!isRepresentativeDialog && (
        <Button
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
          onClick={onGoBack}
          variant="text"
          sx={{
            mb: 2.5,
            color: 'text.secondary',
            '&:hover': {
              backgroundColor: 'action.hover',
              color: 'text.primary',
            },
          }}
          disabled={isMovingTab}
        >
          Go Back
        </Button>
      )}
      <Card
        elevation={0}
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {showTabs && (
          <Box
            sx={{
              borderBottom: 1,
              borderColor: 'divider',
              position: 'sticky',
              top: 0,
              zIndex: 1,
              backgroundColor: 'background.paper',
              borderRadius: '8px 8px 0 0',
            }}
          >
            <Tabs
              value={currentTab}
              onChange={(event, newValue) => {
                const result = onTabChange(event, newValue);
                if (result instanceof Promise) {
                  result.catch(console.error);
                }
              }}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                px: 3,
                py: 1,
                '& .MuiTabs-flexContainer': {
                  gap: 0.5,
                },
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  minHeight: 48,
                  px: 3,
                  py: 1.5,
                  borderRadius: 2,
                  transition: 'all 0.2s ease-in-out',
                  color: 'text.secondary',
                  border: '1px solid transparent',

                  '&:hover': {
                    backgroundColor: 'action.hover',
                    color: 'text.primary',
                  },

                  '&.Mui-selected': {
                    fontWeight: 700,
                    backgroundColor: 'primary.lighter',
                    color: 'primary.main',
                    border: '1px solid',
                    borderColor: 'primary.light',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  },

                  '&.Mui-disabled': {
                    opacity: 0.5,
                    color: 'text.disabled',
                  },
                },

                '& .MuiTabs-indicator': {
                  display: 'none',
                },
              }}
            >
              {tabs.map((tab) => (
                <Tab
                  key={tab.key}
                  label={tab.label}
                  disabled={
                    (isCreateMode && _.findIndex(tabs, { key: tab.key }) !== 0) || isMovingTab
                  }
                />
              ))}
            </Tabs>
          </Box>
        )}
        <CardContent
          sx={{
            p: 3,
            backgroundColor: 'background.default',
            overflow: 'auto',
            maxHeight: 'calc(100vh - 300px)',
            '&:last-child': { pb: 3 },
          }}
        >
          <Box
            key={currentTab}
            sx={{
              animation: 'fadeIn 0.3s ease-in-out',
              '@keyframes fadeIn': {
                '0%': { opacity: 0, transform: 'translateY(8px)' },
                '100%': { opacity: 1, transform: 'translateY(0)' },
              },
            }}
          >
            {children}
          </Box>
        </CardContent>
        <Box
          sx={{
            position: 'sticky',
            bottom: 0,
            backgroundColor: 'background.paper',
            borderTop: 1,
            borderColor: 'divider',
            p: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Button
            variant="outlined"
            onClick={() => {
              const result = onPrevious?.();
              if (result instanceof Promise) {
                result.catch(console.error);
              }
            }}
            disabled={!canGoPrevious || currentTab === 0 || isMovingTab}
            startIcon={<Iconify icon="eva:arrowhead-left-fill" />}
          >
            Previous
          </Button>
          <LoadingButton
            variant="contained"
            onClick={() => {
              const result = onNext?.();
              if (result instanceof Promise) {
                result.catch(console.error);
              }
            }}
            disabled={!canGoNext || isMovingTab}
            endIcon={
              <Iconify icon={isLastTab ? 'eva:checkmark-fill' : 'eva:arrowhead-right-fill'} />
            }
            loading={isMovingTab}
          >
            {isLastTab ? 'Finish' : 'Next'}
          </LoadingButton>
        </Box>
      </Card>
    </Box>
  );
};
