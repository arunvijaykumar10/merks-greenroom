import type { SvgIconProps } from '@mui/material/SvgIcon';

import { memo, forwardRef } from 'react';

import SvgIcon from '@mui/material/SvgIcon';

import { BackgroundShape } from './background-shape';
import { createIllustrationStyles } from './illustration-styles';

// ----------------------------------------------------------------------

type SvgProps = SvgIconProps & { hideBackground?: boolean };

const PayeeOnboardingIllustration = forwardRef<SVGSVGElement, SvgProps>((props, ref) => {
  const { hideBackground, sx, ...other } = props;

  return (
    <SvgIcon
      ref={ref}
      viewBox="0 0 480 360"
      xmlns="http://www.w3.org/2000/svg"
      sx={createIllustrationStyles(sx)}
      {...other}
    >
      {!hideBackground && <BackgroundShape />}

      {/* Person 1 */}
      <circle cx="180" cy="160" r="20" fill="var(--info-lighter)" />
      <circle cx="180" cy="150" r="10" fill="var(--info-main)" opacity="0.7" />
      <path
        d="M165 175 Q180 168 195 175 L195 185 L165 185 Z"
        fill="var(--info-main)"
        opacity="0.7"
      />

      {/* Person 2 */}
      <circle cx="240" cy="160" r="20" fill="var(--success-lighter)" />
      <circle cx="240" cy="150" r="10" fill="var(--success-main)" opacity="0.7" />
      <path
        d="M225 175 Q240 168 255 175 L255 185 L225 185 Z"
        fill="var(--success-main)"
        opacity="0.7"
      />

      {/* Person 3 */}
      <circle cx="300" cy="160" r="20" fill="var(--warning-lighter)" />
      <circle cx="300" cy="150" r="10" fill="var(--warning-main)" opacity="0.7" />
      <path
        d="M285 175 Q300 168 315 175 L315 185 L285 185 Z"
        fill="var(--warning-main)"
        opacity="0.7"
      />

      {/* Large "Not Allowed" symbol */}
      <circle cx="240" cy="200" r="40" fill="var(--error-lighter)" opacity="0.9" />
      <circle cx="240" cy="200" r="35" fill="none" stroke="var(--error-main)" strokeWidth="6" />
      <path
        d="M215 175 L265 225"
        stroke="var(--error-main)"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Message below */}
      <rect x="160" y="260" width="160" height="40" rx="8" fill="var(--grey-100)" opacity="0.8" />

      {/* Text lines */}
      <rect
        x="170"
        y="270"
        width="100"
        height="4"
        rx="2"
        fill="var(--text-secondary)"
        opacity="0.6"
      />
      <rect
        x="170"
        y="280"
        width="140"
        height="4"
        rx="2"
        fill="var(--text-secondary)"
        opacity="0.6"
      />
      <rect
        x="170"
        y="290"
        width="80"
        height="4"
        rx="2"
        fill="var(--text-secondary)"
        opacity="0.6"
      />

      {/* Decorative elements */}
      <circle cx="380" cy="140" r="5" fill="var(--primary-main)" opacity="0.4" />
      <circle cx="120" cy="180" r="3" fill="var(--info-main)" opacity="0.4" />
      <circle cx="360" cy="240" r="4" fill="var(--success-main)" opacity="0.4" />
    </SvgIcon>
  );
});

export default memo(PayeeOnboardingIllustration);
