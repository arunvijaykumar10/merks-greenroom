import { NavUl } from '../nav-section/components';

// ----------------------------------------------------------------------

type NavSubListProps<T = any> = {
  data: T[];
  depth?: number;
  gap?: number | string;
  renderItem: (item: T, depth: number) => React.ReactNode;
};

export function NavSubList({ data, depth = 0, gap = 0.5, renderItem }: Readonly<NavSubListProps>) {
  return <NavUl sx={{ gap }}>{data.map((item: any) => renderItem(item, depth + 1))}</NavUl>;
}
