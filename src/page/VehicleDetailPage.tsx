import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Chip, Button, Grid, Divider, Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import InventoryIcon from '@mui/icons-material/Inventory';
import HistoryIcon from '@mui/icons-material/History';
import CommentIcon from '@mui/icons-material/Comment';
import EventNoteIcon from '@mui/icons-material/EventNote';
import { INITIAL_VEHICLES, getStatus, getCarIconColor } from '../data/vehicles';

// Одна строка "ключ-значение" в блоке характеристик
function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1.2, borderBottom: '1px dashed rgba(20,26,34,0.1)', '&:last-child': { borderBottom: 'none' } }}>
      <Box sx={{ color: 'text.secondary', mt: 0.2 }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
          {value || '—'}
        </Typography>
      </Box>
    </Box>
  );
}

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const vehicle = INITIAL_VEHICLES.find((v) => v.id === id);

  // Если по URL пришёл несуществующий id — аккуратная заглушка, не белый экран
  if (!vehicle) {
    return (
      <Box sx={{ maxWidth: 900, mx: 'auto', p: 2 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Автомобиль с id «{id}» не найден. Возможно, он был удалён или ссылка устарела.
        </Alert>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/catalog')}>
          Вернуться в каталог
        </Button>
      </Box>
    );
  }

  const status = getStatus(vehicle.status);

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 2 }}>
      {/* Кнопка назад */}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/catalog')}
        sx={{ mb: 2, fontWeight: 700 }}
      >
        К каталогу
      </Button>

      {/* HERO: цветная плашка + заголовок */}
      <Paper variant="outlined" className="fh-rise" sx={{ overflow: 'hidden', mb: 3, borderRadius: 4, }}>
        <Grid container>
          {/* Левая цветная часть */}
          <Grid item xs={12} md={5}>
            <Box
              sx={{
                height: { xs: 200, md: '100%' },
                minHeight: 260,
                bgcolor: vehicle.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <DirectionsCarIcon sx={{ fontSize: 120, color: getCarIconColor(vehicle.color) }} />
              <Chip
                label={status.label}
                sx={{
                  position: 'absolute', top: 16, left: 16,
                  bgcolor: status.bg, color: status.color, fontWeight: 800,
                  border: `1px solid ${status.color}55`, px: 0.5,
                }}
              />
              {vehicle.archive && (
                <Chip
                  label="В архиве"
                  sx={{ position: 'absolute', top: 16, right: 16, bgcolor: 'rgba(138,148,166,0.2)', color: '#5B6472', fontWeight: 700 }}
                />
              )}
            </Box>
          </Grid>

          {/* Правая часть с заголовком */}
          <Grid item xs={12} md={7}>
            <Box sx={{ p: { xs: 2.5, md: 4 } }}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', mb: 0.5 }}>
                {vehicle.model}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                {vehicle.equipment} · {vehicle.option}
              </Typography>

              <Box
                sx={{
                  display: 'inline-block', px: 1.5, py: 1, mb: 2, borderRadius: 2,
                  bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider',
                }}
              >
                <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700 }}>
                  VIN
                </Typography>
                <Typography variant="body2" className="fh-mono" sx={{ fontWeight: 700 }}>
                  {vehicle.vin}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button variant="contained" color="secondary" startIcon={<SwapVertIcon />}>
                  Сменить статус
                </Button>
                <Button variant="outlined" startIcon={<EditIcon />}>
                  Редактировать
                </Button>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Сетка характеристик */}
      <Grid container spacing={3}>
        {/* Левая колонка: параметры */}
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2.5, height: '100%', borderRadius: 3 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Характеристики</Typography>
            <Divider sx={{ mb: 1 }} />
            <Fact icon={<LocationOnIcon fontSize="small" />} label="Местоположение" value={vehicle.location} />
            <Fact icon={<SpeedIcon fontSize="small" />} label="Пробег" value={`${vehicle.mileage.toLocaleString('ru-RU')} км`} />
            <Fact icon={<InventoryIcon fontSize="small" />} label="Комплектация" value={vehicle.equipment} />
            <Fact icon={<EventNoteIcon fontSize="small" />} label="Номер расписания" value={vehicle.scheduleNumber} />
            <Fact icon={<DirectionsCarIcon fontSize="small" />} label="Статус SAP" value={vehicle.statusSap} />
          </Paper>
        </Grid>

        {/* Правая колонка: история и комментарии */}
        <Grid item xs={12} md={6}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, height: '100%' }}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <HistoryIcon color="action" />
                <Typography variant="h6">История</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                {vehicle.history || 'История пока не заполнена.'}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, flexGrow: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <CommentIcon color="action" />
                <Typography variant="h6">Комментарии</Typography>
              </Box>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {vehicle.comments || 'Комментариев нет.'}
              </Typography>
            </Paper>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}