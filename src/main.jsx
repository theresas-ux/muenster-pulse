import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './index.css';
import Layout from './components/Layout';
import { AppProvider } from './lib/state';

const Start = lazy(() => import('./pages/Start'));
const Overview = lazy(() => import('./pages/Overview'));
const Channels = lazy(() => import('./pages/Channels'));
const ChannelDetail = lazy(() => import('./pages/ChannelDetail'));
const TrendsDetail = lazy(() => import('./pages/TrendsDetail'));
const Insights = lazy(() => import('./pages/Insights'));
const Compare = lazy(() => import('./pages/Compare'));
const Forecast = lazy(() => import('./pages/Forecast'));
const Recommendations = lazy(() => import('./pages/Recommendations'));
const Report = lazy(() => import('./pages/Report'));
const Methodology = lazy(() => import('./pages/Methodology'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Start />} />
          <Route path="overview" element={<Overview />} />
          <Route path="channels" element={<Channels />} />
          <Route path="channels/trends" element={<TrendsDetail />} />
          <Route path="channels/:id" element={<ChannelDetail />} />
          <Route path="insights" element={<Insights />} />
          <Route path="compare" element={<Compare />} />
          <Route path="forecast" element={<Forecast />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="report" element={<Report />} />
          <Route path="methodology" element={<Methodology />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
    </AppProvider>
  </StrictMode>
);
