import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Box, AppBar, Toolbar, Typography, Chip, Avatar, IconButton, Tooltip, GlobalStyles } from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import HistoryIcon from '@mui/icons-material/History';
import MapIcon from '@mui/icons-material/Map';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../auth/AuthContext';

const link = {
  px: 1.5, py: 0.75, borderRadius: 2, fontWeight: 700, fontSize: '0.9rem',
  color: 'rgba(235,240,255,0.75)', display: 'flex', alignItems: 'center', gap: 0.75,
  '&:hover': { background: 'rgba(255,255,255,0.08)', color: '#fff' },
  '&.active': { background: 'rgba(46,107,255,0.3)', color: '#fff' },
};

export default function Shell() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <Box sx={{
      minHeight: '100vh', bgcolor: '#0B0F1A',
      backgroundImage: 'radial-gradient(1000px 500px at 85% -10%, rgba(46,107,255,0.16), transparent 60%), radial-gradient(800px 400px at -10% 40%, rgba(123,63,242,0.12), transparent 60%)',
    }}>
      <GlobalStyles styles={{
        '*::-webkit-scrollbar': { width: 10, height: 8 },
        '*::-webkit-scrollbar-track': { background: 'rgba(255,255,255,0.04)' },
        '*::-webkit-scrollbar-thumb': { background: 'linear-gradient(180deg,#2E6BFF,#7B3FF2)', borderRadius: 8 },
        '*::-webkit-scrollbar-thumb:hover': { background: '#4d84ff' },
        '::selection': { background: 'rgba(46,107,255,0.4)' },
      }} />
      <AppBar position="fixed" elevation={0} sx={{
        bgcolor: 'rgba(11,15,26,0.85)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(120,150,255,0.18)',
      }}>
        <Toolbar sx={{ gap: 1, maxWidth: 1400, width: '100%', mx: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 2 }}>
            <Box sx={{
              width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center',
              background: 'linear-gradient(135deg,#2E6BFF,#7B3FF2)', boxShadow: '0 0 16px rgba(46,107,255,0.5)',
            }}>
              <DirectionsCarIcon sx={{ color: '#fff', fontSize: 20 }} />
            </Box>
            <Typography sx={{ fontWeight: 900, color: '#fff' }}>
              Fleet<span style={{ color: '#4d84ff' }}>OS</span>
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5, flex: 1, overflowX: 'auto' }}>
            <NavLink to="/catalog" style={{ textDecoration: 'none' }}>
              <Box sx={link}><DirectionsCarIcon sx={{ fontSize: 18 }} />Каталог</Box>
            </NavLink>
            <NavLink to="/map" style={{ textDecoration: 'none' }}>
              <Box sx={link}><MapIcon sx={{ fontSize: 18 }} />Карта</Box>
            </NavLink>
            {user?.role === 'ADMIN' && (
              <>
                <NavLink to="/admin" style={{ textDecoration: 'none' }}>
                  <Box sx={link}><AdminPanelSettingsIcon sx={{ fontSize: 18 }} />Админ</Box>
                </NavLink>
                <NavLink to="/audit" style={{ textDecoration: 'none' }}>
                  <Box sx={link}><HistoryIcon sx={{ fontSize: 18 }} />История</Box>
                </NavLink>
              </>
            )}
          </Box>
          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip size="small" label={user.role === 'ADMIN' ? 'админ' : 'работник'}
                sx={{ bgcolor: 'rgba(123,63,242,0.25)', color: '#c9a6ff', fontWeight: 800 }} />
              <Avatar sx={{ width: 30, height: 30, bgcolor: '#2E6BFF', fontSize: 14, fontWeight: 800 }}>
                {user.name.charAt(0).toUpperCase()}
              </Avatar>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem', display: { xs: 'none', sm: 'block' } }}>
                {user.name}
              </Typography>
              <Tooltip title="Выйти">
                <IconButton onClick={async () => { await logout(); nav('/login'); }}
                  sx={{ color: 'rgba(235,240,255,0.7)', '&:hover': { color: '#ff6b6b' } }}>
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