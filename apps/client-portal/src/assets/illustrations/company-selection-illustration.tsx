import type { SvgIconProps } from '@mui/material/SvgIcon';

import { memo, forwardRef } from 'react';

import SvgIcon from '@mui/material/SvgIcon';

import { BackgroundShape } from './background-shape';
import { createIllustrationStyles } from './illustration-styles';

// ----------------------------------------------------------------------

type SvgProps = SvgIconProps & { hideBackground?: boolean };

const CompanySelectionIllustration = forwardRef<SVGSVGElement, SvgProps>((props, ref) => {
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

      {/* Building/Company icon */}
      <rect
        x="180"
        y="120"
        width="120"
        height="140"
        rx="8"
        fill="var(--primary-light)"
        opacity="0.8"
      />
      <rect x="190" y="130" width="100" height="120" rx="4" fill="var(--primary-main)" />

      {/* Windows */}
      <rect x="200" y="140" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="225" y="140" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="250" y="140" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="200" y="165" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="225" y="165" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="250" y="165" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="200" y="190" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="225" y="190" width="15" height="15" rx="2" fill="var(--primary-lighter)" />
      <rect x="250" y="190" width="15" height="15" rx="2" fill="var(--primary-lighter)" />

      {/* Door */}
      <rect x="225" y="220" width="15" height="30" rx="2" fill="var(--primary-darker)" />

      {/* Cursor/pointer */}
      <path
        d="M320 180 L335 195 L325 200 L330 210 L320 215 L310 200 L315 195 Z"
        fill="var(--primary-darker)"
      />

      {/* Selection arrows */}
      <path
        d="M140 200 L160 190 L160 195 L175 195 L175 205 L160 205 L160 210 Z"
        fill="var(--warning-main)"
        opacity="0.8"
      />
      <path
        d="M340 200 L320 190 L320 195 L305 195 L305 205 L320 205 L320 210 Z"
        fill="var(--warning-main)"
        opacity="0.8"
      />

      {/* Decorative elements */}
      <circle cx="120" cy="150" r="8" fill="var(--info-main)" opacity="0.6" />
      <circle cx="360" cy="170" r="6" fill="var(--success-main)" opacity="0.6" />
      <circle cx="380" cy="220" r="4" fill="var(--error-main)" opacity="0.6" />
    </SvgIcon>
  );
});

export default memo(CompanySelectionIllustration);
