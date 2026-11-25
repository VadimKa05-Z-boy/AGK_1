import { useState, useMemo} from 'react';
import {
  Box, Typography, TextField, MenuItem, Select, FormControl, InputLabel, Chip,
  Button, Grid, Paper, // <-- Иконок здесь больше нет
} from '@mui/material';

// Иконки импортируются строго отсюда:
import SearchIcon from '@mui/icons-material/Search';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import { useNavigate } from 'react-router-dom';

// --- Начальные мок-данные (ТВОЯ НОВАЯ СТРУКТУРА) ---
const INITIAL_VEHICLES = [
  { id: '1', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234567', statusSap: 'DRV', status: 'НЗП', location: 'Республика Беларусь / испытания', mileage: 15, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#ffffff' },
  { id: '2', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234568', statusSap: 'DRV', status: 'НЗП', location: 'НАМИ / испытания', mileage: 3002, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#ee0606' },
  { id: '3', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234569', statusSap: 'DRV', status: 'НЗП', location: 'НАМИ / испытания', mileage: 15, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#aec1ff' },
  { id: '4', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234570', statusSap: 'DRV', status: 'НЗП', location: 'Бронницы / испытания', mileage: 0, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#070707' },
  { id: '5', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234571', statusSap: 'DRV', status: 'НЗП', location: 'Калуга / наша парковка', mileage: 0, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#2eeb15' },
];

// --- Конфигурация статусов (АДАПТИРОВАНО ПОД ТВОИ ДАННЫЕ) ---
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  'НЗП': { label: 'НЗП', color: '#2E6BFF', bg: 'rgba(46,107,255,0.1)' },
  'В работе': { label: 'В работе', color: '#1FA971', bg: 'rgba(31,169,113,0.1)' },
  'Списан': { label: 'Списан', color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' },
};

export default function CatalogPage() {
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate();

  // --- ЛОГИКА ИМПОРТА ЗАКОММЕНТИРОВАНА ---
  // const [error, setError] = useState<string | null>(null);
  // const [importedCount, setImportedCount] = useState<number | null>(null);
  // const [preview, setPreview] = useState<any[]>([]);
  // const [previewOpen, setPreviewOpen] = useState(false);
  // const fileRef = useRef<HTMLInputElement>(null);
  // const handleFileSelect = (e) => { ... }
  // const confirmImport = () => { ... }

  // Живая фильтрация (АДАПТИРОВАНО ПОД НОВЫЕ ПОЛЯ: model, option, vin)
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const q = search.toLowerCase();
      const matchesSearch = !q ||
        v.vin.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.option.toLowerCase().includes(q);
      
      const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [vehicles, search, statusFilter]);

  // Очистка всего каталога (для тестов)
  const clearAll = () => setVehicles([]);

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', p: 2 }}>
      {/* Заголовок + кнопки */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>Каталог автомобилей</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Всего: {vehicles.length} · Показано: {filteredVehicles.length}
            {/* Чип импорта убран */}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {/* Кнопка импорта и скрытый input закомментированы */}
          {/* <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleFileSelect} /> */}
          {/* <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => fileRef.current?.click()}>Импорт Excel</Button> */}
          
          <Button variant="outlined" color="error" onClick={clearAll} sx={{ borderRadius: 2 }}>
            Очистить
          </Button>
          <Button variant="contained" color="secondary" sx={{ borderRadius: 2, fontWeight: 700 }}>
            Добавить вручную
          </Button>
        </Box>
      </Box>

      {/* Alert об ошибках импорта убран */}

      {/* Каталог */}
      {filteredVehicles.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
          <DirectionsCarIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6">Ничего не найдено</Typography>
          <Typography variant="body2">Попробуйте изменить параметры поиска</Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {filteredVehicles.map((v) => {
            // Безопасное получение статуса (если в моке будет что-то новое, не упадёт)
            const status = STATUS_CONFIG[v.status] || { label: v.status, color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' };
            
            return (
              <Grid item xs={12} sm={6} md={4} xl={3} key={v.id}>
                <Paper
                  variant="outlined"
                  sx={{
                    borderRadius: 3, overflow: 'hidden',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(20,26,34,0.1)', borderColor: 'secondary.main' },
                    cursor: 'pointer',
                  }}
                >
                  {/* Цветная шапка карточки */}
                  <Box sx={{ height: 120, bgcolor: v.color, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DirectionsCarIcon sx={{ fontSize: 64, color: v.color === '#ffffff' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.3)' }} />
                    <Chip
                      label={status.label} size="small"
                      sx={{ position: 'absolute', top: 12, right: 12, bgcolor: status.bg, color: status.color, fontWeight: 700, border: `1px solid ${status.color}44` }}
                    />
                  </Box>
                   
                  {/* Тело карточки (АДАПТИРОВАНО ПОД ТВОИ ПОЛЯ) */}
                  <Box sx={{ p: 2.5 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5, lineHeight: 1.2 }}>{v.model}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: '0.85rem' }}>{v.option}</Typography>
                    <Typography variant="caption" className="fh-mono" sx={{ display: 'block', mb: 2, p: 0.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                      VIN: {v.vin}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                        <LocationOnIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2" noWrap>{v.location}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                        <SpeedIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2">{v.mileage.toLocaleString('ru-RU')} км</Typography>
                      </Box>
                    </Box>
                    
                    <Button
                      variant="outlined"
                      fullWidth
                      onClick={() => navigate(`/catalog/${v.id}`)}
                      sx={{ borderRadius: 2, fontWeight: 600 }}
                    >
                      Подробнее
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Dialog предпросмотра и Snackbar закомментированы/удалены */}
    </Box>
  );
}