import type { PopoverOrigin } from '@mui/material/Popover';

export type PopoverOriginPair = {
  anchorOrigin: PopoverOrigin;
  transformOrigin: PopoverOrigin;
};

export const createOriginPair = (
  anchorVertical: 'top' | 'center' | 'bottom',
  anchorHorizontal: 'left' | 'center' | 'right',
  transformVertical: 'top' | 'center' | 'bottom',
  transformHorizontal: 'left' | 'center' | 'right'
): PopoverOriginPair => ({
  anchorOrigin: { vertical: anchorVertical, horizontal: anchorHorizontal },
  transformOrigin: { vertical: transformVertical, horizontal: transformHorizontal },
});

export const flipHorizontal = (origin: PopoverOrigin): PopoverOrigin => {
  if (origin.horizontal === 'left') return { ...origin, horizontal: 'right' };
  if (origin.horizontal === 'right') return { ...origin, horizontal: 'left' };
  return origin;
};

export const flipOriginPair = (pair: PopoverOriginPair): PopoverOriginPair => ({
  anchorOrigin: flipHorizontal(pair.anchorOrigin),
  transformOrigin: flipHorizontal(pair.transformOrigin),
});
