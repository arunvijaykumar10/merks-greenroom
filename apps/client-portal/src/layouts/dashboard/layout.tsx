import type { StepIconProps } from '@mui/material';
import type { Breakpoint } from '@mui/material/styles';
import type { NavSectionProps } from 'src/components/nav-section';

import { merge } from 'es-toolkit';
import React, { useMemo } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';
import { Step, Stepper, StepLabel } from '@mui/material';
import { iconButtonClasses } from '@mui/material/IconButton';

import { usePayrollStepper } from 'src/hooks/usePayrollStepper';
import { usePayrollBreadcrumbs } from 'src/hooks/usePayrollBreadcrumbs';

import { fDate } from 'src/utils/format-time';

import { Logo } from 'src/components/logo';
import { Iconify } from 'src/components/iconify';
import { useSettingsContext } from 'src/components/settings';
import { CustomStepIcon } from 'src/components/custom-step-icon';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useAuthContext } from 'src/auth/hooks';

import { NavMobile } from './nav-mobile';
import { VerticalDivider } from './content';
import { NavVertical } from './nav-vertical';
import { layoutClasses } from '../core/classes';
import { NavHorizontal } from './nav-horizontal';
import { MainSection } from '../core/main-section';
import { useNavData } from '../nav-config-dashboard';
import { MenuButton } from '../components/menu-button';
import { HeaderSection } from '../core/header-section';
import { LayoutSection } from '../core/layout-section';
import { AccountDrawer } from '../components/account-drawer';
import { dashboardLayoutVars, dashboardNavColorVars } from './css-vars';
import { NotificationsDrawer } from '../components/notifications-drawer';
import { UnionTransitionAlert } from '../components/UnionTransitionAlert';

import type { MainSectionProps } from '../core/main-section';
import type { HeaderSectionProps } from '../core/header-section';
import type { LayoutSectionProps } from '../core/layout-section';

// ----------------------------------------------------------------------

const StepIconComponent = ({ index, ...props }: StepIconProps & { index: number }) => (
  <CustomStepIcon {...props} index={index} />
);

const stepperSx = {
  '& .MuiStepLabel-label': {
    fontSize: '0.875rem',
    fontWeight: 500,
    '&.Mui-active': {
      color: 'primary.main',
      fontWeight: 600,
    },
    '&.Mui-completed': {
      color: 'success.main',
      fontWeight: 500,
    },
  },
  '& .MuiStepConnector-line': {
    borderLeftWidth: 2,
    borderColor: 'divider',
  },
  '& .MuiStepConnector-root.Mui-completed .MuiStepConnector-line': {
    borderColor: 'success.main',
  },
  '& .MuiStepConnector-root.Mui-active .MuiStepConnector-line': {
    borderColor: 'primary.main',
  },
};

const createStepIcon = (index: number) => (props: StepIconProps) => (
  <StepIconComponent {...props} index={index} />
);

const StepperComponent = ({
  steps,
  activeStepName,
  handleStepClick,
  restrictClicks = false,
}: {
  steps: string[];
  activeStepName: string;
  handleStepClick: (stepName: string) => void;
  restrictClicks?: boolean;
}) => {
  const activeStep = steps.indexOf(activeStepName);

  return (
    <Box sx={{ p: 2, pt: 3 }}>
      {steps.length > 0 && (
        <Stepper activeStep={activeStep} orientation="vertical" sx={stepperSx}>
          {steps.map((label, index) => {
            const isClickable = restrictClicks ? index <= activeStep + 1 : true;
            const hoverStyles = isClickable
              ? { '& .MuiStepLabel-label': { color: 'primary.main' } }
              : undefined;

            return (
              <Step key={label}>
                <StepLabel
                  slots={{ stepIcon: createStepIcon(index) }}
                  sx={{
                    cursor: isClickable ? 'pointer' : 'default',
                    '&:hover': hoverStyles,
                  }}
                  onClick={() => {
                    if (isClickable) {
                      handleStepClick(label);
                    }
                  }}
                >
                  {label}
                </StepLabel>
              </Step>
            );
          })}
        </Stepper>
      )}
    </Box>
  );
};

type StepperProps = {
  steps: string[];
  activeStepName: string;
  handleStepClick: (stepName: string) => void;
  handleNext?: () => Promise<void>;
  handleBack?: () => void;
};

const useStepNavigation = (props: StepperProps, variant?: 'payee' | 'payroll') => {
  const { handleStepClick } = props;

  return (stepName: string) => {
    handleStepClick(stepName);
  };
};

const getStepBgColor = (isActive: boolean, isCompleted: boolean) => {
  if (isActive) return 'primary.main';
  if (isCompleted) return 'success.main';
  return 'grey.300';
};

const getStepHoverBgColor = (isActive: boolean, isCompleted: boolean) => {
  if (isActive) return 'primary.dark';
  if (isCompleted) return 'success.dark';
  return 'grey.400';
};

const MiniStepperComponent = ({
  steps,
  activeStepName,
  handleStepClick,
}: {
  steps: string[];
  activeStepName: string;
  handleStepClick: (stepName: string) => void;
}) => {
  const activeStep = steps.indexOf(activeStepName);

  return (
    <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {steps.map((step, index) => {
        const isActive = index === activeStep;
        const isCompleted = index < activeStep;
        const bgColor = getStepBgColor(isActive, isCompleted);
        const hoverBgColor = getStepHoverBgColor(isActive, isCompleted);

        return (
          <Box
            key={`step-${index}-${step}`}
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <Box
              onClick={() => handleStepClick(step)}
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                bgcolor: bgColor,
                color: index <= activeStep ? 'white' : 'text.secondary',
                '&:hover': { bgcolor: hoverBgColor },
              }}
            >
              {index + 1}
            </Box>
            {index < steps.length - 1 && (
              <Box
                sx={{
                  width: 2,
                  height: 16,
                  bgcolor: isCompleted ? 'success.main' : 'grey.300',
                  my: 0.5,
                }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
};

const CustomStepper = (props: StepperProps) => (
  <StepperComponent {...props} handleStepClick={useStepNavigation(props)} restrictClicks />
);

type MiniStepperProps = StepperProps & {
  variant: 'payee' | 'payroll';
};

const MiniStepper = ({ variant, ...props }: MiniStepperProps) => (
  <MiniStepperComponent {...props} handleStepClick={useStepNavigation(props, variant)} />
);

const MiniPayrollStepper = (props: StepperProps) => <MiniStepper {...props} variant="payroll" />;

type LayoutBaseProps = Pick<LayoutSectionProps, 'sx' | 'children' | 'cssVars'>;

export type DashboardLayoutProps = LayoutBaseProps & {
  layoutQuery?: Breakpoint;
  slotProps?: {
    header?: HeaderSectionProps;
    nav?: {
      data?: NavSectionProps['data'];
    };
    main?: MainSectionProps;
  };
};
function DashboardLayout({
  sx,
  cssVars,
  children,
  slotProps,
  layoutQuery = 'lg',
}: DashboardLayoutProps) {
  const theme = useTheme();

  const settings = useSettingsContext();

  const navVars = dashboardNavColorVars(theme, settings.state.navColor, settings.state.navLayout);

  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();
  const { user, currentCompany } = useAuthContext();

  const dynamicNavData = useNavData();
  const { breadcrumbs: payrollBreadcrumbs, isPayrollRoute } = usePayrollBreadcrumbs();
  const payrollStepperProps = usePayrollStepper();

  const isUnionTransitionPending = useMemo(
    () => currentCompany?.union_transition_status === 'pending',
    [currentCompany]
  );

  const isUnionTransitionComplete = useMemo(
    () => currentCompany?.union_transition_status === 'complete',
    [currentCompany]
  );

  const unionTransitionMessage = useMemo(
    () =>
      isUnionTransitionPending
        ? 'Company union configuration has changed. Update all payee union statuses to complete the transition and ensure accurate payroll processing.'
        : 'Union transition completed. All payee union statuses have been updated.',
    [isUnionTransitionPending]
  );

  const effectiveDate = useMemo(
    () =>
      currentCompany?.effective_start_date
        ? fDate(currentCompany?.effective_start_date, 'ddd. MMM DD, YYYY')
        : null,
    [currentCompany?.effective_start_date]
  );

  // Use custom nav data or dynamic nav data based on user role
  const navData = React.useMemo(
    () => slotProps?.nav?.data ?? dynamicNavData,
    [slotProps?.nav?.data, dynamicNavData]
  );

  const isNavMini = settings.state.navLayout === 'mini';
  const isNavHorizontal = settings.state.navLayout === 'horizontal';
  const isNavVertical = isNavMini || settings.state.navLayout === 'vertical';

  const renderHeader = () => {
    const headerSlotProps: HeaderSectionProps['slotProps'] = {
      container: {
        maxWidth: false,
        sx: {
          ...(isNavVertical && { px: { [layoutQuery]: 5 } }),
          ...(isNavHorizontal && {
            bgcolor: 'var(--layout-nav-bg)',
            height: { [layoutQuery]: 'var(--layout-nav-horizontal-height)' },
            [`& .${iconButtonClasses.root}`]: { color: 'var(--layout-nav-text-secondary-color)' },
          }),
        },
      },
    };

    const headerSlots: HeaderSectionProps['slots'] = {
      topArea: (
        <Alert severity="info" sx={{ display: 'none', borderRadius: 0 }}>
          This is an info Alert.
        </Alert>
      ),
      bottomArea: isNavHorizontal ? (
        <NavHorizontal data={navData} layoutQuery={layoutQuery} cssVars={navVars.section} />
      ) : null,
      leftArea: (
        <>
          {/** @slot Nav mobile */}
          <MenuButton
            onClick={onOpen}
            sx={{ mr: 1, ml: -1, [theme.breakpoints.up(layoutQuery)]: { display: 'none' } }}
          />
          <NavMobile
            data={stepperContent ? [{ items: [], customContent: stepperContent }] : navData}
            open={open}
            onClose={onClose}
            cssVars={navVars.section}
          />
          {/** @slot Logo */}
          {isNavHorizontal && (
            <Logo
              sx={{
                display: 'none',
                [theme.breakpoints.up(layoutQuery)]: { display: 'inline-flex' },
              }}
            />
          )}

          {/** @slot Divider */}
          {isNavHorizontal && (
            <VerticalDivider sx={{ [theme.breakpoints.up(layoutQuery)]: { display: 'flex' } }} />
          )}

          {isPayrollRoute && payrollBreadcrumbs && (
            <CustomBreadcrumbs links={payrollBreadcrumbs} sx={{ ml: 2 }} />
          )}
        </>
      ),
      rightArea: (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0, sm: 0.75 } }}>
          {(isUnionTransitionPending || isUnionTransitionComplete) && (
            <UnionTransitionAlert
              isUnionTransitionPending={isUnionTransitionPending}
              unionTransitionMessage={unionTransitionMessage}
              effectiveDate={effectiveDate}
            />
          )}
          {/** @slot Account drawer */}
          <NotificationsDrawer />
          <AccountDrawer
            data={[
              {
                label: 'Account Details',
                icon: <Iconify icon="solar:user-id-bold" />,
              },
              ...(user?.user?.super_admin
                ? []
                : [
                    {
                      label: 'Notification Settings',
                      icon: <Iconify icon="solar:bell-bing-bold-duotone" />,
                    },
                  ]),
              {
                label: 'Help and Support',
                icon: <Iconify icon="solar:info-circle-bold" />,
              },
            ]}
          />
        </Box>
      ),
    };

    return (
      <HeaderSection
        layoutQuery={layoutQuery}
        disableElevation={isNavVertical}
        data-testid="app-header"
        className="app-header"
        {...slotProps?.header}
        slots={{ ...headerSlots, ...slotProps?.header?.slots }}
        slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {})}
        sx={slotProps?.header?.sx}
      />
    );
  };

  // Prepare stepper content for both sidebar and mobile nav
  let stepperContent: React.ReactNode = null;
  let miniStepperContent: React.ReactNode = null;
  if (isPayrollRoute && !currentCompany?.suspended) {
    const adaptedPayrollProps = {
      steps: payrollStepperProps.steps,
      activeStepName:
        payrollStepperProps.steps[payrollStepperProps.activeStep] || payrollStepperProps.steps[0],
      handleStepClick: async (stepName: string) => {
        const stepIndex = payrollStepperProps.steps.indexOf(
          stepName as (typeof payrollStepperProps.steps)[number]
        );
        if (stepIndex >= 0) {
          payrollStepperProps.handleStepClick(stepIndex);
        }
      },
      handleNext: payrollStepperProps.handleNext,
      handleBack: payrollStepperProps.handleBack,
    };
    stepperContent = <CustomStepper {...adaptedPayrollProps} />;
    miniStepperContent = <MiniPayrollStepper {...adaptedPayrollProps} />;
  }

  const hasStepperRoute = useMemo(() => isPayrollRoute, [isPayrollRoute]);

  let navDataWithStepper: (NavSectionProps['data'][0] & { customContent?: React.ReactNode })[];
  if (stepperContent && !isNavMini) {
    navDataWithStepper = [{ items: [], customContent: stepperContent }];
  } else if (hasStepperRoute && isNavMini) {
    navDataWithStepper = [];
  } else {
    navDataWithStepper = navData;
  }

  const renderSidebar = () => (
    <NavVertical
      data={navDataWithStepper}
      isNavMini={isNavMini}
      layoutQuery={layoutQuery}
      cssVars={navVars.section}
      onToggleNav={() =>
        settings.setField(
          'navLayout',
          settings.state.navLayout === 'vertical' ? 'mini' : 'vertical'
        )
      }
      slots={{
        topArea:
          miniStepperContent && isNavMini ? (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 2.5 }}>
                <Logo isSingle />
              </Box>
              {miniStepperContent}
            </Box>
          ) : undefined,
      }}
    />
  );

  const renderFooter = () => null;

  const renderMain = () => <MainSection {...slotProps?.main}>{children}</MainSection>;

  return (
    <LayoutSection
      /** **************************************
       * @Header
       *************************************** */
      headerSection={renderHeader()}
      /** **************************************
       * @Sidebar
       *************************************** */
      sidebarSection={isNavHorizontal ? null : renderSidebar()}
      /** **************************************
       * @Footer
       *************************************** */
      footerSection={renderFooter()}
      /** **************************************
       * @Styles
       *************************************** */
      cssVars={{ ...dashboardLayoutVars(theme), ...navVars.layout, ...cssVars }}
      sx={[
        {
          [`& .${layoutClasses.sidebarContainer}`]: {
            [theme.breakpoints.up(layoutQuery)]: {
              pl: isNavMini ? 'var(--layout-nav-mini-width)' : 'var(--layout-nav-vertical-width)',
              transition: theme.transitions.create(['padding-left'], {
                easing: 'var(--layout-transition-easing)',
                duration: 'var(--layout-transition-duration)',
              }),
            },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {renderMain()}
    </LayoutSection>
  );
}

export default DashboardLayout;
