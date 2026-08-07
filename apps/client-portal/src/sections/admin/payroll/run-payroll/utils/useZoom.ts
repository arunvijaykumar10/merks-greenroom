import { useState, useEffect, useCallback } from 'react';

interface ZoomOptions {
  minZoom?: number;
  maxZoom?: number;
  step?: number;
  defaultZoom?: number;
  enableKeyboardShortcuts?: boolean;
  enableWheelZoom?: boolean;
  contentSelector?: string;
}

export const useZoom = (options: ZoomOptions = {}) => {
  const {
    minZoom = 0.5,
    maxZoom = 2,
    step = 0.1,
    defaultZoom = 1,
    enableKeyboardShortcuts = true,
    enableWheelZoom = true,
    contentSelector = '.payroll-step-content',
  } = options;

  const [zoomLevel, setZoomLevel] = useState(defaultZoom);

  const zoomIn = useCallback(() => {
    setZoomLevel((prev) => Math.min(prev + step, maxZoom));
  }, [step, maxZoom]);

  const zoomOut = useCallback(() => {
    setZoomLevel((prev) => Math.max(prev - step, minZoom));
  }, [step, minZoom]);

  const resetZoom = useCallback(() => {
    setZoomLevel(defaultZoom);
  }, [defaultZoom]);

  const setZoom = useCallback(
    (level: number) => {
      setZoomLevel(Math.min(Math.max(level, minZoom), maxZoom));
    },
    [minZoom, maxZoom]
  );

  // Apply zoom only to content area, not fixed elements
  useEffect(() => {
    const contentElement = document.querySelector(contentSelector);
    if (contentElement) {
      const htmlElement = contentElement as HTMLElement;

      // Apply scale transform
      htmlElement.style.transform = `scale(${zoomLevel})`;
      htmlElement.style.transformOrigin = 'top left';
      htmlElement.style.transition = 'transform 0.2s ease-in-out';

      // Adjust dimensions to prevent scrolling when zoomed
      htmlElement.style.width = `${100 / zoomLevel}%`;
      htmlElement.style.height = 'auto';
    }
  }, [zoomLevel, contentSelector]);

  useEffect(() => {
    if (!enableKeyboardShortcuts) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case '=':
          case '+':
            event.preventDefault();
            zoomIn();
            break;
          case '-':
            event.preventDefault();
            zoomOut();
            break;
          case '0':
            event.preventDefault();
            resetZoom();
            break;
          default:
            break;
        }
      }
    };

    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboardShortcuts, zoomIn, zoomOut, resetZoom]);

  // Wheel zoom only on content area
  useEffect(() => {
    if (!enableWheelZoom) return undefined;

    const handleWheel = (event: Event) => {
      const wheelEvent = event as WheelEvent;
      if (wheelEvent.ctrlKey || wheelEvent.metaKey) {
        wheelEvent.preventDefault();
        const delta = wheelEvent.deltaY > 0 ? -step : step;
        setZoomLevel((prev) => Math.min(Math.max(prev + delta, minZoom), maxZoom));
      }
    };

    const contentElement = document.querySelector(contentSelector);
    if (contentElement) {
      contentElement.addEventListener('wheel', handleWheel, { passive: false });
      return () => contentElement.removeEventListener('wheel', handleWheel);
    }
    return undefined;
  }, [enableWheelZoom, step, minZoom, maxZoom, contentSelector]);

  return {
    zoomLevel,
    zoomIn,
    zoomOut,
    resetZoom,
    setZoom,
    isMinZoom: zoomLevel <= minZoom,
    isMaxZoom: zoomLevel >= maxZoom,
    zoomPercentage: Math.round(zoomLevel * 100),
  };
};
