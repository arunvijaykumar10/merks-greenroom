import { megaMenuClasses } from '../styles';
import { createMegaMenuNavList } from '../../shared/mega-menu-base';

export const NavList = createMegaMenuNavList('horizontal', {
  [`& .${megaMenuClasses.item.arrow}`]: { transform: 'rotate(90deg)' },
});
