import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Alert, Button, CssBaseline, Snackbar, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import { FleetProvider, useFleet } from './store';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import VehicleDetail from './pages/VehicleDetail';
import MapPage from './pages/MapPage';
import Documents from './pages/Documents';
import History from './pages/History';
function GlobalSnack() {
  const { snack, closeSnack, undo } = useFleet();
  return (
    <Snackbar open={!!snack} autoHideDuration={5000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} action={snack?.undoable ? <Button color="secondary" size="small" onClick={undo}>Отменить</Button> : undefined}>
      <Alert onClose={closeSnack} severity="success" variant="filled" sx={{ bgcolor: '#151A21', color: '#F2F3EF', '& .MuiAlert-icon': { color: '#FFB020' } }}>{snack?.message}</Alert>
    </Snackbar>
  );
}
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FleetProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/vehicles/:id" element={<VehicleDetail />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/history" element={<History />} />
            </Route>
          </Routes>
          <GlobalSnack />
        </BrowserRouter>
      </FleetProvider>
    </ThemeProvider>
  );
}
