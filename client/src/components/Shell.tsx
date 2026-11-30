import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Box, AppBar, Toolbar, Typography, Chip, Avatar, IconButton, Tooltip, GlobalStyles } from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import HistoryIcon from '@mui/icons-material/History';
import MapIcon from '@mui/icons-material/Map';
import HomeIcon from '@mui/icons-material/Home';
import LogoutIcon from '@mui/icons-material/Logout';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useAuth } from '../auth/AuthContext';
import { useThemeMode } from '../theme';

const link = {
  px: 1.5, py: 0.75, borderRadius: 2, fontWeight: 700, fontSize: '0.9rem',
  color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 0.75,
  '&:hover': { background: 'var(--hover)', color: 'var(--text)' },
  '&.active': { background: 'rgba(46,107,255,0.3)', color: '#fff' },
};

export default function Shell() {
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const nav = useNavigate();
  return (
    <Box sx={{
      minHeight: '100vh', bgcolor: 'var(--bg)',
      backgroundImage: 'radial-gradient(1000px 500px at 85% -10%, rgba(46,107,255,0.16), transparent 60%), radial-gradient(800px 400px at -10% 40%, rgba(123,63,242,0.12), transparent 60%)',
    }}>
      <GlobalStyles styles={{
        '*::-webkit-scrollbar': { width: 10, height: 8 },
        '*::-webkit-scrollbar-track': { background: 'rgba(120,150,255,0.06)' },
        '*::-webkit-scrollbar-thumb': { background: 'linear-gradient(180deg,#2E6BFF,#7B3FF2)', borderRadius: 8 },
        '::selection': { background: 'rgba(46,107,255,0.4)' },
      }} />
      <AppBar position="fixed" elevation={0} sx={{
        bgcolor: 'var(--appbar)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
      }}>
        <Toolbar sx={{ gap: 1, maxWidth: 1400, width: '100%', mx: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 2 }}>
            <Box sx={{ width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#2E6BFF,#7B3FF2)', boxShadow: '0 0 16px rgba(46,107,255,0.5)' }}>
              <DirectionsCarIcon sx={{ color: '#fff', fontSize: 20 }} />
            </Box>
            <Typography sx={{ fontWeight: 900, color: 'var(--text)' }}>
              Fleet<span style={{ color: '#4d84ff' }}>OS</span>
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5, flex: 1, overflowX: 'auto' }}>
            <NavLink to="/" style={{ textDecoration: 'none' }}>
              <Box sx={link}><HomeIcon sx={{ fontSize: 18 }} />Главная</Box>
            </NavLink>
            <NavLink to="/catalog" style={{ textDecoration: 'none' }}>
              <Box sx={link}><DirectionsCarIcon sx={{ fontSize: 18 }} />Каталог</Box>
            </NavLink>
            <NavLink to="/map" style={{ textDecoration: 'none' }}>
              <Box sx={link}><MapIcon sx={{ fontSize: 18 }} />Карта</Box>
            </NavLink>
            <NavLink to="/audit" style={{ textDecoration: 'none' }}>
              <Box sx={link}><HistoryIcon sx={{ fontSize: 18 }} />История</Box>
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" style={{ textDecoration: 'none' }}>
                <Box sx={link}><AdminPanelSettingsIcon sx={{ fontSize: 18 }} />Админ</Box>
              </NavLink>
            )}
          </Box>
          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Tooltip title={mode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}>
                <IconButton onClick={toggle} sx={{ color: 'var(--text-2)', '&:hover': { color: 'var(--text)' } }}>
                  {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
              <Chip size="small" label={user.role === 'ADMIN' ? 'админ' : 'работник'}
                sx={{ bgcolor: 'rgba(123,63,242,0.25)', color: '#c9a6ff', fontWeight: 800 }} />
              <Tooltip title="Мой профиль">
                <IconButton onClick={() => nav('/profile')} sx={{ p: 0 }}>
                  <Avatar src={user.avatar} sx={{ width: 32, height: 32, bgcolor: '#2E6BFF', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>
                    {user.name.charAt(0).toUpperCase()}
                  </Avatar>
                </IconButton>
              </Tooltip>
              <Typography sx={{ color: 'var(--text)', fontWeight: 700, fontSize: '0.9rem', display: { xs: 'none', sm: 'block' } }}>
                {user.name}
              </Typography>
              <Tooltip title="Выйти">
                <IconButton onClick={async () => { await logout(); nav('/login'); }}
                  sx={{ color: 'var(--text-2)', '&:hover': { color: '#ff6b6b' } }}>
                  <LogoutIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Toolbar>
      </AppBar>
      <Box sx={{ pt: { xs: 8, sm: 9 }, pb: 6, maxWidth: 1400, mx: 'auto', px: 2 }}>
        <Outlet />
      </Box>
    </Box>
  );
}