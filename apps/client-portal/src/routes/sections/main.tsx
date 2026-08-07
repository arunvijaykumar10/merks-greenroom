import type { RouteObject } from 'react-router';

import { Outlet } from 'react-router';
import { lazy, Suspense } from 'react';

import { SplashScreen } from 'src/components/loading-screen';

// ----------------------------------------------------------------------

// Error
const Page500 = lazy(() => import('src/pages/common/error/500'));
const Page403 = lazy(() => import('src/pages/common/error/403'));
const Page404 = lazy(() => import('src/pages/common/error/404'));
const Page401 = lazy(() => import('src/pages/common/error/401'));

// ----------------------------------------------------------------------

export const mainRoutes: RouteObject[] = [
  {
    element: (
      <Suspense fallback={<SplashScreen />}>
        <Outlet />
      </Suspense>
    ),
    children: [
      {
        path: 'error',
        children: [
          { path: '500', element: <Page500 /> },
          { path: '404', element: <Page404 /> },
          { path: '403', element: <Page403 /> },
          { path: '401', element: <Page401 /> },
        ],
      },
    ],
  },
];
