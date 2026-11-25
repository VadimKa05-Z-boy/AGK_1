import { useState } from 'react';
import { Routes, Route } from 'react-router-dom'; // useNavigate пока не нужен, убрали
import { Box, CssBaseline, Typography, useTheme } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';

import { theme } from './theme';
import Header from './components/Header';
import ProfilePage from './page/ProfilePage';  
import CatalogPage from './page/CatalogPage';
import VehicleDetailPage from './page/VehicleDetailPage';

// Заглушка для главной страницы
function HomePage() {
  return (
    <Box sx={{ p: 4, border: '2px dashed #ccc', borderRadius: 3, textAlign: 'center', color: 'text.secondary' }}>
      <Typography variant="h6">Главная страница</Typography>
      <Typography variant="body2" sx={{ mt: 1 }}>Добро пожаловать в FleetHub!</Typography>
    </Box>
  );
}

// Заглушки для остальных страниц (чтобы не было 404)
function HistoryPage() { return <Box sx={{p:4}}><Typography>История</Typography></Box> }
function DocumentPage() { return <Box sx={{p:4}}><Typography>Документы</Typography></Box> }

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        
        <Header title="FleetHub" onMenuClick={() => setMobileOpen(true)} />

        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 4 }, mt: 8 }}>
          <Routes>
            {/* 🎯 ВАЖНО: Пути здесь должны ТОЧНО совпадать с путями в Header */}
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />       {/* Исправили с /katalog на /catalog */}
            <Route path="/catalog/:id" element={<VehicleDetailPage />} />  
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/history" element={<HistoryPage />} />       {/* Добавили, чтобы не было 404 */}
            <Route path="/document" element={<DocumentPage />} />     {/* Добавили, чтобы не было 404 */}
            
            <Route path="*" element={<Typography variant="h5">Страница не найдена (404)</Typography>} />
          </Routes>
        </Box>
      </Box>
    </ThemeProvider>
  );
}