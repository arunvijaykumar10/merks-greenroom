import type { SvgIconProps } from '@mui/material/SvgIcon';

import { memo, forwardRef } from 'react';

import SvgIcon from '@mui/material/SvgIcon';

import { BackgroundShape } from './background-shape';
import { createIllustrationStyles } from './illustration-styles';

// ----------------------------------------------------------------------

type SvgProps = SvgIconProps & { hideBackground?: boolean };

const CompanyOnboardingIllustration = forwardRef<SVGSVGElement, SvgProps>((props, ref) => {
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

      {/* Main building */}
      <rect
        x="200"
        y="120"
        width="80"
        height="120"
        rx="8"
        fill="var(--primary-lighter)"
        stroke="var(--primary-main)"
        strokeWidth="2"
      />

      {/* Building windows */}
      <rect
        x="215"
        y="135"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="235"
        y="135"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="255"
        y="135"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />

      <rect
        x="215"
        y="155"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="235"
        y="155"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="255"
        y="155"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />

      <rect
        x="215"
        y="175"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="235"
        y="175"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />
      <rect
        x="255"
        y="175"
        width="12"
        height="12"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.3"
      />

      {/* Building door */}
      <rect
        x="235"
        y="210"
        width="12"
        height="30"
        rx="2"
        fill="var(--primary-main)"
        opacity="0.5"
      />

      {/* Setup/configuration icon */}
      <circle cx="320" cy="160" r="25" fill="var(--warning-lighter)" />
      <circle cx="320" cy="160" r="15" fill="var(--warning-main)" opacity="0.8" />
      <circle cx="320" cy="160" r="8" fill="var(--warning-lighter)" />

      {/* Gear teeth */}
      <rect x="318" y="140" width="4" height="8" rx="2" fill="var(--warning-main)" />
      <rect x="318" y="172" width="4" height="8" rx="2" fill="var(--warning-main)" />
      <rect x="305" y="158" width="8" height="4" rx="2" fill="var(--warning-main)" />
      <rect x="327" y="158" width="8" height="4" rx="2" fill="var(--warning-main)" />

      {/* Progress arrow */}
      <path
        d="M150 180 L170 160 L165 160 L165 150 L155 150 L155 160 L150 160 Z"
        fill="var(--success-main)"
        opacity="0.8"
      />

      {/* Decorative elements */}
      <circle cx="380" cy="200" r="6" fill="var(--info-main)" opacity="0.4" />
      <circle cx="120" cy="140" r="4" fill="var(--success-main)" opacity="0.4" />
    </SvgIcon>
  );
});

export default memo(CompanyOnboardingIllustration);
