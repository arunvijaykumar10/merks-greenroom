import type { SvgIconProps } from '@mui/material/SvgIcon';

import { memo, forwardRef } from 'react';

import { CONFIG } from 'src/global-config';

import BaseIllustration from './BaseIllustration';

// ----------------------------------------------------------------------

type SvgProps = SvgIconProps & { hideBackground?: boolean };

const UnauthorizedIllustration = forwardRef<SVGSVGElement, SvgProps>((props, ref) => (
  <BaseIllustration ref={ref} {...props}>
    <image
      href={`${CONFIG.assetsDir}/assets/illustrations/characters/character-3.webp`}
      height="300"
      x="220"
      y="30"
    />

    <path
      fill="var(--primary-main)"
      d="M420.3 115.7c0-5.1-4.6-9.2-9.7-8.4-1.9-3.6-5.8-5.9-10-5.8 4.2-21.2-29.5-21.2-25.3 0-8.6-.8-14.8 9.3-10.2 16.5 2 3.4 5.8 5.5 9.9 5.4h38.2v-.1c4.1-.4 7.1-3.8 7.1-7.6z"
      opacity="0.08"
    />

    <path
      fill="#90CAF9"
      d="M105.1 135.3c56.5-1 56.4-84.9 0-85.8-56.4 1-56.4 84.9 0 85.8z"
      opacity="0.12"
    />

    <path fill="#42A5F5" d="M105.1 115.2c29.7-.5 29.7-44.1 0-44.6-29.7.5-29.7 44.1 0 44.6z" />

    <circle cx="120" cy="250" r="40" fill="url(#paint1_linear)" />

    <path
      fill="var(--primary-darker)"
      d="M250 190c-65 1.3-74 93.2-10.5 107 78.5 11.4 89.5-103 10.5-107zm-46.2 54c-1-38.8 47.5-61.3 76.3-35.4l-65.2 65.2c-7.3-8.3-11-18.9-11.1-29.8zm46.2 46.2c-11 0-21.6-3.9-29.8-11.1l65.2-65.2c25.9 28.8 3.3 77.3-35.4 76.3z"
    />

    <defs>
      <linearGradient
        id="paint1_linear"
        x1="80"
        x2="80"
        y1="210"
        y2="290"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="var(--primary-light)" />
        <stop offset="1" stopColor="var(--primary-dark)" />
      </linearGradient>
    </defs>
  </BaseIllustration>
));

export default memo(UnauthorizedIllustration);
