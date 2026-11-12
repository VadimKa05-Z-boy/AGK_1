import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AppBar, Badge, Box, Button, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Popover, Toolbar, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DashboardIcon from '@mui/icons-material/SpaceDashboard';
import MapIcon from '@mui/icons-material/Map';
import DescriptionIcon from '@mui/icons-material/Description';
import HistoryIcon from '@mui/icons-material/History';
import NotificationsIcon from '@mui/icons-material/Notifications';
import BoltIcon from '@mui/icons-material/Bolt';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { useFleet } from '../store';
import { generateNotifications } from '../domain';
const NAV = [
  { to: '/', label: 'Дашборд', icon: <DashboardIcon /> },
  { to: '/catalog', label: 'Каталог автомобилей', icon: <DirectionsCarIcon /> },
  { to: '/map', label: 'Карта и парковки', icon: <MapIcon /> },
  { to: '/documents', label: 'Документы', icon: <DescriptionIcon /> },
  { to: '/history', label: 'История изменений', icon: <HistoryIcon /> },
];
const WIDTH = 264;
export default function MainLayout() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState<HTMLElement | null>(null);
  const { db, markRead, markAllRead, resetDemo } = useFleet();
  const nav = useNavigate(); const loc = useLocation();
  const notifications = useMemo(() => generateNotifications(db), [db]);
  const unread = notifications.filter((n) => !db.readNotifications.includes(n.id));
  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#151A21', color: '#F2F3EF' }}>
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.2 }}>
        <Box sx={{ width: 38, height: 38, borderRadius: 2.5, bgcolor: '#FFB020', display: 'grid', placeItems: 'center', color: '#151A21' }}><BoltIcon /></Box>
        <Box><Typography sx={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.02em' }}>FleetHub</Typography><Typography className="fh-mono" sx={{ fontSize: 10, color: '#8A94A6', letterSpacing: '0.14em' }}>УЧЁТ АВТОПАРКА</Typography></Box>
      </Box>
      <Divider sx={{ borderColor: 'rgba(242,243,239,0.1)' }} />
      <List sx={{ px: 1.2, py: 1.5, flex: 1 }}>
        {NAV.map((n) => { const active = n.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.to); return (
          <ListItemButton key={n.to} onClick={() => { nav(n.to); setOpen(false); }} sx={{ borderRadius: 2.5, mb: 0.5, color: active ? '#FFB020' : '#C6CBD4', bgcolor: active ? 'rgba(255,176,32,0.12)' : 'transparent', '&:hover': { bgcolor: 'rgba(255,176,32,0.08)' } }}>
            <ListItemIcon sx={{ color: 'inherit', minWidth: 38 }}>{n.icon}</ListItemIcon>
            <ListItemText primary={n.label} primaryTypographyProps={{ fontWeight: active ? 800 : 600, fontSize: 14 }} />
            {active && <Box className="fh-live" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#FFB020' }} />}
          </ListItemButton> ); })}
      </List>
      <Box sx={{ p: 2 }}>
        <Button fullWidth size="small" startIcon={<RestartAltIcon />} onClick={resetDemo} sx={{ color: '#8A94A6', border: '1px solid rgba(242,243,239,0.15)', '&:hover': { color: '#FFB020', borderColor: '#FFB020' } }}>Сбросить демо-данные</Button>
        <Typography variant="caption" sx={{ display: 'block', mt: 1.2, color: '#5B6472', textAlign: 'center' }}>Локальный прототип · данные демонстрационные</Typography>
      </Box>
    </Box>
  );
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {desktop ? <Drawer variant="permanent" sx={{ width: WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: WIDTH, boxSizing: 'border-box', border: 'none' } }}>{drawer}</Drawer>
        : <Drawer open={open} onClose={() => setOpen(false)} sx={{ '& .MuiDrawer-paper': { width: WIDTH, border: 'none' } }}>{drawer}</Drawer>}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'rgba(242,243,239,0.85)', backdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(20,26,34,0.08)', color: 'text.primary' }}>
          <Toolbar sx={{ gap: 1 }}>
            {!desktop && <IconButton onClick={() => setOpen(true)}><MenuIcon /></IconButton>}
            <Typography sx={{ fontWeight: 800, flex: 1 }}>{NAV.find((n) => (n.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.to)))?.label ?? 'FleetHub'}</Typography>
            <Tooltip title="Уведомления"><IconButton onClick={(e) => setBell(e.currentTarget)}><Badge badgeContent={unread.length} color="error"><NotificationsIcon /></Badge></IconButton></Tooltip>
            <Button variant="contained" color="secondary" onClick={() => nav('/catalog?new=1')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>+ Автомобиль</Button>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ p: { xs: 2, md: 3.5 }, maxWidth: 1440, mx: 'auto' }}><Outlet /></Box>
      </Box>
      <Popover open={!!bell} anchorEl={bell} onClose={() => setBell(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ width: 380, maxWidth: '92vw', p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}><Typography fontWeight={800}>Уведомления</Typography><Button size="small" startIcon={<DoneAllIcon />} onClick={() => markAllRead(notifications.map((n) => n.id))}>Прочитать все</Button></Box>
          <Box sx={{ maxHeight: 380, overflow: 'auto', display: 'grid', gap: 1 }}>
            {notifications.length === 0 && <Typography variant="body2" color="text.secondary">Пока нет событий по правилам ТО/документов.</Typography>}
            {notifications.map((n) => (
              <Box key={n.id} onClick={() => { markRead(n.id); setBell(null); nav(`/vehicles/${n.vehicleId}`); }} sx={{ p: 1.4, borderRadius: 2, cursor: 'pointer', border: '1px solid rgba(20,26,34,0.1)', bgcolor: db.readNotifications.includes(n.id) ? 'transparent' : 'rgba(255,176,32,0.08)', '&:hover': { borderColor: '#FFB020' } }}>
                <Typography variant="subtitle2" sx={{ color: n.severity === 'error' ? '#E5484D' : n.severity === 'warning' ? '#B7791F' : '#2E6BFF' }}>{n.title}</Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.4 }}>{n.message}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Popover>
    </Box>
  );
}
