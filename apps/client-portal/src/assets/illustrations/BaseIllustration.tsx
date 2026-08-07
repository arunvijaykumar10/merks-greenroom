import type { SvgIconProps } from '@mui/material/SvgIcon';

import { memo, forwardRef } from 'react';

import SvgIcon from '@mui/material/SvgIcon';

import { BackgroundShape } from './background-shape';
import { createIllustrationStyles } from './illustration-styles';

// ----------------------------------------------------------------------

type SvgProps = SvgIconProps & { hideBackground?: boolean };

const BaseIllustration = forwardRef<SVGSVGElement, SvgProps & { children: React.ReactNode }>(
  (props, ref) => {
    const { hideBackground, sx, children, ...other } = props;

    return (
      <SvgIcon
        ref={ref}
        viewBox="0 0 480 360"
        xmlns="http://www.w3.org/2000/svg"
        sx={createIllustrationStyles(sx, { includePrimaryLighter: true })}
        {...other}
      >
        {!hideBackground && <BackgroundShape />}
        {children}
      </SvgIcon>
    );
  }
);

export default memo(BaseIllustration);
