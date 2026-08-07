import { flipOriginPair, createOriginPair, type PopoverOriginPair } from '../shared/popover-utils';

import type { ElementRect } from './hooks';
import type { ArrowPlacement } from './types';

// ----------------------------------------------------------------------

const ORIGIN_MAP: Record<ArrowPlacement, PopoverOriginPair> = {
  'top-left': createOriginPair('bottom', 'left', 'top', 'left'),
  'top-center': createOriginPair('bottom', 'center', 'top', 'center'),
  'top-right': createOriginPair('bottom', 'right', 'top', 'right'),
  'bottom-left': createOriginPair('top', 'left', 'bottom', 'left'),
  'bottom-center': createOriginPair('top', 'center', 'bottom', 'center'),
  'bottom-right': createOriginPair('top', 'right', 'bottom', 'right'),
  'left-top': createOriginPair('top', 'right', 'top', 'left'),
  'left-center': createOriginPair('center', 'right', 'center', 'left'),
  'left-bottom': createOriginPair('bottom', 'right', 'bottom', 'left'),
  'right-top': createOriginPair('top', 'left', 'top', 'right'),
  'right-center': createOriginPair('center', 'left', 'center', 'right'),
  'right-bottom': createOriginPair('bottom', 'left', 'bottom', 'right'),
};

export function getPopoverOrigin(placement: ArrowPlacement, isRtl = false): PopoverOriginPair {
  const originPair = ORIGIN_MAP[placement];
  return isRtl ? flipOriginPair(originPair) : originPair;
}

// ----------------------------------------------------------------------

/**
 * Calculates the arrow offset to center it on the anchor while clamping within the paper bounds.
 */
export function getArrowOffset(anchorRect: ElementRect, paperRect: ElementRect, arrowSize: number) {
  // Calculate the center of the anchor relative to the paper
  const anchorCenterX = anchorRect.left - paperRect.left + anchorRect.width / 2;
  const anchorCenterY = anchorRect.top - paperRect.top + anchorRect.height / 2;

  // Initial offset so arrow is centered on anchor
  let offsetX = anchorCenterX - arrowSize / 2;
  let offsetY = anchorCenterY - arrowSize / 2;

  // Clamp the arrow position so it doesn't overflow the paper
  const minOffset = arrowSize / 2;
  const maxOffsetX = paperRect.width - arrowSize * 2;
  const maxOffsetY = paperRect.height - arrowSize * 2;

  offsetX = Math.max(minOffset, Math.min(offsetX, maxOffsetX));
  offsetY = Math.max(minOffset, Math.min(offsetY, maxOffsetY));

  return { offsetX, offsetY };
}
