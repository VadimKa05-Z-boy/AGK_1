import {
  AppBar, Toolbar, Typography, IconButton, Badge, Avatar, Box, Button, List, 
  ListItem, ListItemButton, ListItemIcon, ListItemText, useMediaQuery, useTheme,
} from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HomeIcon from '@mui/icons-material/Home';
import ArticleIcon from '@mui/icons-material/Article';
import HistoryIcon from '@mui/icons-material/History';

interface HeaderProps {
  title?: string;
  onMenuClick: () => void;
}

export default function Header({ title = 'FleetHub', onMenuClick }: HeaderProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const location = useLocation();

  // 🎯 ВАЖНО: Пути здесь должны ТОЧНО совпадать с путями в App.tsx
  const menuItems = [
    { label: 'Главная', path: '/', icon: <HomeIcon /> },
    { label: 'Каталог', path: '/catalog', icon: <DirectionsCarIcon /> }, // Исправили путь!
    { label: 'История', path: '/history', icon: <HistoryIcon /> },
    { label: 'Документы', path: '/document', icon: <ArticleIcon /> }
  ];

  return (
    <AppBar position="fixed" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', zIndex: theme.zIndex.drawer + 1 }}>
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: 64 }}>

        {/* ЛЕВАЯ ЧАСТЬ */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {isMobile && (
            <IconButton edge="start" color="inherit" onClick={onMenuClick} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}>
            {title}
          </Typography>
        </Box>

        {/* ЦЕНТРАЛЬНАЯ ЧАСТЬ (МЕНЮ) */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
          <List sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <ListItem key={item.path} disablePadding>
                  <ListItemButton
                    component={Link}       // 👈 Это и есть "ссылка". Она меняет URL в браузере 
                    to={item.path}         // 👈 На этот адрес 
                    selected={isActive}
                    sx={{
                      borderRadius: 2,
                      color: 'text.secondary',
                      '&.Mui-selected': { bgcolor: 'rgba(255, 176, 32, 0.1)', color: '#FFB020', '&:hover': { bgcolor: 'rgba(255, 176, 32, 0.2)' } },
                    }}
                  >
                    <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Box>

        {/* ПРАВАЯ ЧАСТЬ */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
          <IconButton color="inherit" size="large" sx={{ ml: { xs: 0, sm: 1 } }}>
            <Badge badgeContent={3} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>

          <Button
            component={Link}
            to="/profile"
            disableRipple
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.5, ml: { xs: 0, sm: 1 }, pl: { xs: 0, sm: 1 },
              borderLeft: { xs: 'none', sm: '1px solid' }, borderColor: { xs: 'transparent', sm: 'divider' },
              borderRadius: 2, textTransform: 'none', color: 'text.primary', p: 1,
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>Администратор</Typography>
              <Typography variant="caption" color="text.secondary">fleet@corp.local</Typography>
            </Box>
            <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', width: 36, height: 36, fontWeight: 700 }}>A</Avatar>
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}