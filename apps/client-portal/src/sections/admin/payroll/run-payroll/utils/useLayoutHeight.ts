import { useState, useEffect } from 'react';

interface LayoutHeightOptions {
  includePayrollSummaryTabs?: boolean;
  includeUnionDetailHeader?: boolean;
  includeExpandBox?: boolean;
  includeTableHeader?: boolean;
  includeTablePagination?: boolean;
  includeTabs?: boolean;
  includeTableSelectedAction?: boolean;
  expandBoxRef?: React.RefObject<HTMLElement>;
  headerRef?: React.RefObject<HTMLElement>;
  paginationRef?: React.RefObject<HTMLElement>;
  tabsRef?: React.RefObject<HTMLElement>;
  selectedActionRef?: React.RefObject<HTMLElement>;
}

const getElementFullHeight = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  const styles = globalThis.getComputedStyle(element);

  const marginTop = Number.parseFloat(styles.marginTop) || 0;
  const marginBottom = Number.parseFloat(styles.marginBottom) || 0;
  const paddingTop = Number.parseFloat(styles.paddingTop) || 0;
  const paddingBottom = Number.parseFloat(styles.paddingBottom) || 0;
  const borderTop = Number.parseFloat(styles.borderTopWidth) || 0;
  const borderBottom = Number.parseFloat(styles.borderBottomWidth) || 0;

  return (
    rect.height + marginTop + marginBottom + paddingTop + paddingBottom + borderTop + borderBottom
  );
};

const getContainerSpacing = (element: HTMLElement) => {
  const styles = globalThis.getComputedStyle(element);

  const paddingTop = Number.parseFloat(styles.paddingTop) || 0;
  const paddingBottom = Number.parseFloat(styles.paddingBottom) || 0;
  const marginTop = Number.parseFloat(styles.marginTop) || 0;
  const marginBottom = Number.parseFloat(styles.marginBottom) || 0;
  const gap = Number.parseFloat(styles.gap) || 0;
  const rowGap = Number.parseFloat(styles.rowGap) || 0;

  return paddingTop + paddingBottom + marginTop + marginBottom + gap + rowGap;
};

export const useLayoutHeight = (options: LayoutHeightOptions = {}) => {
  const [layoutHeight, setLayoutHeight] = useState(200);

  useEffect(() => {
    const addElementHeight = (selector: string, isContainer = false) => {
      const element = document.querySelector(selector);
      if (!element) return 0;
      return isContainer
        ? getContainerSpacing(element as HTMLElement)
        : getElementFullHeight(element as HTMLElement);
    };

    const addConditionalHeight = (condition: boolean, selector: string, extraHeight = 0) => {
      if (!condition) return 0;
      const element = document.querySelector(selector);
      return element ? getElementFullHeight(element as HTMLElement) + extraHeight : 0;
    };

    const addRefHeight = (condition: boolean, ref?: React.RefObject<HTMLElement>) =>
      condition && ref?.current ? getElementFullHeight(ref.current) : 0;

    const calculateFixedElements = () => {
      const stepLayoutContainer = document.querySelector('.payroll-step-layout');
      const cardContainer = stepLayoutContainer?.querySelector('.MuiCard-root');

      return (
        addElementHeight('[data-testid="app-header"]') +
        addElementHeight('.payroll-step-layout', true) +
        addElementHeight('[data-testid="payroll-step-header"]') +
        addElementHeight('[data-testid="payroll-step-footer"]') +
        (cardContainer ? getContainerSpacing(cardContainer as HTMLElement) : 0)
      );
    };

    const calculateConditionalElements = () =>
      addConditionalHeight(
        !!options.includePayrollSummaryTabs,
        '[data-testid="payroll-summary-tabs"]',
        20
      ) +
      addConditionalHeight(
        !!options.includeUnionDetailHeader,
        '[data-testid="union-detail-header"]'
      ) +
      addRefHeight(!!options.includeTableHeader, options.headerRef) +
      addRefHeight(!!options.includeTabs, options.tabsRef) +
      addRefHeight(!!options.includeTableSelectedAction, options.selectedActionRef) +
      addRefHeight(!!options.includeTablePagination, options.paginationRef) +
      addRefHeight(!!options.includeExpandBox, options.expandBoxRef);

    const updateHeights = () => {
      const totalHeight = calculateFixedElements() + calculateConditionalElements() + 8;
      setLayoutHeight(totalHeight);
    };

    updateHeights();
    globalThis.addEventListener('resize', updateHeights);
    return () => globalThis.removeEventListener('resize', updateHeights);
  }, [
    options.includePayrollSummaryTabs,
    options.includeUnionDetailHeader,
    options.includeExpandBox,
    options.includeTableHeader,
    options.includeTablePagination,
    options.includeTabs,
    options.includeTableSelectedAction,
    options.expandBoxRef,
    options.headerRef,
    options.paginationRef,
    options.tabsRef,
    options.selectedActionRef,
  ]);

  return layoutHeight;
};
