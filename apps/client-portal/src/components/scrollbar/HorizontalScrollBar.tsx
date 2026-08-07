import { useRef, useState, useEffect } from 'react';

import { Box, alpha, useTheme } from '@mui/material';

interface HorizontalScrollBarProps {
  children: React.ReactNode;
}

export function HorizontalScrollBar({ children }: Readonly<HorizontalScrollBarProps>) {
  const theme = useTheme();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = () => {
    if (scrollRef.current) {
      // Find the actual scrollable table element
      const tableElement = scrollRef.current.querySelector('table');
      const containerElement =
        scrollRef.current.querySelector('[role="table"], .MuiTableContainer-root') ||
        scrollRef.current;

      if (tableElement && containerElement) {
        const { scrollLeft, scrollWidth, clientWidth } = containerElement;
        const hasOverflow = tableElement.offsetWidth > clientWidth;
        const canLeft = hasOverflow && scrollLeft > 5;
        const canRight = hasOverflow && scrollLeft < scrollWidth - clientWidth - 5;
        setCanScrollLeft(canLeft);
        setCanScrollRight(canRight);
      }
    }
  };

  useEffect(() => {
    const element = scrollRef.current;
    if (element) {
      // Listen to scroll events on the container that actually scrolls
      const scrollContainer = element.querySelector('.MuiTableContainer-root') || element;

      scrollContainer.addEventListener('scroll', updateScrollState);

      const resizeObserver = new ResizeObserver(() => {
        updateScrollState();
      });
      resizeObserver.observe(element);

      const timeoutId = setTimeout(updateScrollState, 100);

      return () => {
        scrollContainer.removeEventListener('scroll', updateScrollState);
        resizeObserver.disconnect();
        clearTimeout(timeoutId);
      };
    }
    return undefined;
  }, []);

  return (
    <Box sx={{ position: 'relative' }}>
      <Box
        ref={scrollRef}
        sx={{
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollSnapType: 'x mandatory',
        }}
      >
        {children}
      </Box>

      {canScrollLeft && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            width: 35,
            background: `linear-gradient(to right, ${alpha(theme.palette.primary.light, 0.4)}, transparent)`,
            pointerEvents: 'none',
            zIndex: 15,
          }}
        />
      )}

      {canScrollRight && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: 35,
            background: `linear-gradient(to left, ${alpha(theme.palette.primary.light, 0.4)}, transparent)`,
            pointerEvents: 'none',
            zIndex: 15,
          }}
        />
      )}
    </Box>
  );
}
