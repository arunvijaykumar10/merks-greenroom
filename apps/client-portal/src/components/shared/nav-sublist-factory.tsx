import { NavUl } from '../nav-section/components';

type NavSubListProps = {
  data: any[];
  render?: any;
  depth?: number;
  cssVars?: any;
  slotProps?: any;
  checkPermissions?: any;
  enabledRootRedirect?: boolean;
  NavListComponent: React.ComponentType<any>;
};

export function createNavSubList(
  NavListComponent: React.ComponentType<any>,
  defaultGap: string | number = 0.5
) {
  return function NavSubList({
    data,
    render,
    cssVars,
    depth = 0,
    slotProps,
    checkPermissions,
    enabledRootRedirect,
  }: Omit<NavSubListProps, 'NavListComponent'>) {
    const gap = defaultGap === 'var(--nav-item-gap)' ? 'var(--nav-item-gap)' : defaultGap;

    return (
      <NavUl sx={{ gap }}>
        {data.map((list) => (
          <NavListComponent
            key={list.title}
            data={list}
            render={render}
            depth={depth + 1}
            cssVars={cssVars}
            slotProps={slotProps}
            checkPermissions={checkPermissions}
            enabledRootRedirect={enabledRootRedirect}
          />
        ))}
      </NavUl>
    );
  };
}
