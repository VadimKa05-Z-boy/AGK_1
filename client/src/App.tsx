import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CircularProgress, Box, ThemeProvider, CssBaseline } from '@mui/material';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { ThemeModeCtx, buildTheme } from './theme';
import type { Mode } from './theme';
import Shell from './components/Shell';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import VehicleDetailPage from './pages/VehicleDetailPage';
import MapPage from './pages/MapPage';
import AdminPage from './pages/AdminPage';
import AuditPage from './pages/AuditPage';
import ProfilePage from './pages/ProfilePage';

const Load = () => (
  <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'var(--bg)' }}>
    <CircularProgress sx={{ color: '#2E6BFF' }} />
  </Box>
);

function Guard({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <Load />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'ADMIN') return <Navigate to="/catalog" replace />;
  return <>{children}</>;
}

function LoginRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Load />;
  if (user) return <Navigate to="/" replace />;
  return <LoginPage />;
}

export default function App() {
  const [mode, setMode] = useState<Mode>(() =>
    localStorage.getItem('fleet.mode') === 'light' ? 'light' : 'dark');
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    localStorage.setItem('fleet.mode', mode);
  }, [mode]);
  const toggle = () => setMode(m => (m === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeModeCtx.Provider value={{ mode, toggle }}>
      <ThemeProvider theme={buildTheme(mode)}>
        <CssBaseline />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginRoute />} />
              <Route element={<Guard><Shell /></Guard>}>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/catalog/:id" element={<VehicleDetailPage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/admin" element={<Guard admin><AdminPage /></Guard>} />
                <Route path="/audit" element={<AuditPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ThemeModeCtx.Provider>
  );
}