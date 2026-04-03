import { App as AntApp, ConfigProvider, Spin } from 'antd';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { ReleaseAdminProvider } from './context/release-admin-context';
import { AdminShell } from './layouts/admin-shell';

const DashboardPage = lazy(() => import('./pages/dashboard-page'));
const ApplicationsPage = lazy(() => import('./pages/applications-page'));
const ApplicationDetailPage = lazy(() => import('./pages/application-detail-page'));
const ReleasesPage = lazy(() => import('./pages/releases-page'));
const ReleaseDetailPage = lazy(() => import('./pages/release-detail-page'));
const ArtifactsPage = lazy(() => import('./pages/artifacts-page'));

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1d4ed8',
          colorBgLayout: '#f3f7ff',
          colorBorderSecondary: 'rgba(15, 23, 42, 0.08)',
          borderRadius: 20,
          fontFamily:
            '"Avenir Next", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
        },
        components: {
          Card: {
            borderRadiusLG: 24,
          },
          Layout: {
            bodyBg: '#f3f7ff',
            siderBg: 'rgba(255,255,255,0.88)',
            headerBg: 'transparent',
          },
          Menu: {
            itemBorderRadius: 14,
            itemMarginInline: 10,
            itemMarginBlock: 8,
          },
          Button: {
            borderRadius: 999,
          },
          Drawer: {
            borderRadiusLG: 24,
          },
        },
      }}
    >
      <AntApp>
        <ReleaseAdminProvider>
          <BrowserRouter>
            <Suspense fallback={<div className="page-loading"><Spin size="large" /></div>}>
              <Routes>
                <Route element={<AdminShell />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/applications" element={<ApplicationsPage />} />
                  <Route path="/applications/:id" element={<ApplicationDetailPage />} />
                  <Route path="/releases" element={<ReleasesPage />} />
                  <Route path="/releases/:id" element={<ReleaseDetailPage />} />
                  <Route path="/artifacts" element={<ArtifactsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ReleaseAdminProvider>
      </AntApp>
    </ConfigProvider>
  );
}
