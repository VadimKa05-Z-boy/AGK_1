import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Chip, Button, Grid, Divider, Alert, Tabs, Tab, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Menu, MenuItem,
  Snackbar, Tooltip, CircularProgress,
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
import ImageIcon from '@mui/icons-material/Image';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { api } from '../api/client';
import type { VehicleDto, EntryDto, Att } from '../api/client';
import { STATUS_CONFIG, getStatus } from '../data/vehicles';
import { useAuth } from '../auth/AuthContext';
import Fact from '../components/Fact';
import CarCarousel from '../components/CarCarousel';
import JournalEntry from '../components/JournalEntry';
import { fb, dataUrl } from '../utils/format';

export default function VehicleDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [v, setV] = useState<VehicleDto | null | undefined>(undefined);
  const [tab, setTab] = useState<'comments' | 'media' | 'history'>('comments');
  const [info, setInfo] = useState<'about' | 'specs'>('about');
  const [viewer, setViewer] = useState<{ photos: string[]; index: number } | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState({ location: '', mileage: '', equipment: '', scheduleNumber: '', option: '' });
  const [text, setText] = useState('');
  const [att, setAtt] = useState<Att[]>([]);
  const [busy, setBusy] = useState(false);
  const [snack, setSnack] = useState<{ msg: string; undo?: () => void } | null>(null);
  const pRef = useRef<HTMLInputElement>(null);
  const fRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) return;
    api.vehicle(id).then(setV).catch(() => setV(null));
  }, [id]);

  useEffect(() => {
    if (editOpen && v) {
      setDraft({ location: v.location, mileage: String(v.mileage), equipment: v.equipment, scheduleNumber: v.scheduleNumber, option: v.option });
    }
  }, [editOpen, v]);

  const counts = useMemo(() => ({
    c: v?.entries.filter(e => e.kind === 'comment').length ?? 0,
    m: v?.entries.filter(e => e.attachments.length > 0).length ?? 0,
    h: v?.entries.filter(e => e.kind === 'history').length ?? 0,
  }), [v]);

  const visible = useMemo(() =>
    (v?.entries ?? []).filter(e =>
      tab === 'media' ? e.attachments.length > 0 : tab === 'history' ? e.kind === 'history' : e.kind === 'comment'),
    [v, tab]);

  if (v === undefined) {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress sx={{ color: '#2E6BFF' }} /></Box>;
  }
  if (v === null) {
    return (
      <Box>
        <Alert severity="warning" sx={{ mb: 2 }}>Автомобиль не найден.</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => nav('/catalog')} sx={{ color: 'var(--link)' }}>Вернуться</Button>
      </Box>
    );
  }

  const st = getStatus(v.status);
  const di = att.filter(a => a.kind === 'image');
  const df = att.filter(a => a.kind === 'file');

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const fs = Array.from(e.target.files ?? []);
    e.target.value = '';
    const add: Att[] = [];
    for (const [i, f] of fs.entries()) {
      add.push({ id: 'd' + Date.now() + i, kind: f.type.startsWith('image/') ? 'image' : 'file', name: f.name, url: await dataUrl(f), size: f.size });
    }
    setAtt(p => [...p, ...add]);
  };

  const addEntry = async () => {
    if (!text.trim() && !att.length) return;
    setBusy(true);
    try {
      const nv = await api.addEntry(v.id, {
        kind: 'comment', source: 'manual',
        text: text.trim() || 'Вложения без описания',
        author: user?.name ?? 'Вы', attachments: att,
      });
      setV(nv); setText(''); setAtt([]); setTab('comments');
      setSnack({ msg: 'Запись добавлена' });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
    finally { setBusy(false); }
  };

  const delEntry = async (en: EntryDto) => {
    try {
      const nv = await api.deleteEntry(v.id, en.id);
      setV(nv);
      setSnack({
        msg: 'Запись удалена',
        undo: async () => {
          setV(await api.addEntry(v.id, { kind: en.kind, source: en.source, text: en.text, author: en.author, attachments: en.attachments }));
        },
      });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  const changeStatus = async (s: string) => {
    setAnchor(null);
    if (s === v.status) return;
    try { setV(await api.patchVehicle(v.id, { status: s })); setSnack({ msg: 'Статус: ' + s }); }
    catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  const save = async () => {
    const m = parseInt(draft.mileage, 10);
    try {
      setV(await api.patchVehicle(v.id, {
        location: draft.location,
        mileage: Number.isNaN(m) ? undefined : m,
        equipment: draft.equipment, scheduleNumber: draft.scheduleNumber, option: draft.option,
      }));
      setEditOpen(false);
      setSnack({ msg: 'Данные обновлены' });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => nav('/catalog')} sx={{ mb: 2, fontWeight: 700, color: 'var(--link)' }}>
        К каталогу
      </Button>
      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <CarCarousel photos={v.photos} color={v.color} onOpen={i => setViewer({ photos: v.photos, index: i })} />
        </Grid>
        <Grid item xs={12} md={5}>
          <Paper elevation={0} sx={{
            borderRadius: 4, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden',
            bgcolor: 'var(--panel)', border: '1px solid var(--border-2)',
          }}>
            <Tabs value={info} onChange={(_, x) => setInfo(x)} variant="fullWidth"
              sx={{
                borderBottom: '1px solid var(--border)',
                '& .MuiTab-root': { color: 'var(--text-2)', fontWeight: 800 },
                '& .Mui-selected': { color: 'var(--link)' },
              }}>
              <Tab value="about" label="О машине" />
              <Tab value="specs" label="Характеристики" />
            </Tabs>
            <Box sx={{ p: 3, overflowY: 'auto', flexGrow: 1 }}>
              {info === 'about' ? (
                <>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: 'var(--text)', mb: 0.5 }}>{v.model}</Typography>
                  <Typography sx={{ mb: 2, color: 'var(--text-2)' }}>{v.equipment} · {v.option}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip label={st.label} sx={{ bgcolor: st.bg, color: st.color, fontWeight: 800 }} />
                    {v.archive && <Chip label="В архиве" sx={{ bgcolor: 'rgba(138,148,166,0.2)', color: '#8A94A6', fontWeight: 700 }} />}
                  </Box>
                  <Box sx={{
                    display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1, mb: 2.5, borderRadius: 2,
                    bgcolor: 'var(--accent-soft)', border: '1px solid var(--border-2)',
                  }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="caption" sx={{ color: 'var(--text-3)', fontWeight: 700 }}>VIN</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text)', wordBreak: 'break-all' }}>{v.vin}</Typography>
                    </Box>
                    <Tooltip title="Скопировать">
                      <IconButton size="small"
                        onClick={() => navigator.clipboard.writeText(v.vin).then(() => setSnack({ msg: 'VIN скопирован' }))}
                        sx={{ color: 'var(--text-2)' }}>
                        <ContentCopyIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button variant="contained" startIcon={<SwapVertIcon />} onClick={e => setAnchor(e.currentTarget)}
                      sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700 }}>
                      Сменить статус
                    </Button>
                    <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}
                      sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>
                      Редактировать
                    </Button>
                  </Box>
                  <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}
                    PaperProps={{ sx: { bgcolor: 'var(--panel-solid)', border: '1px solid var(--border-2)' } }}>
                    {Object.entries(STATUS_CONFIG).map(([k, c]) => (
                      <MenuItem key={k} selected={k === v.status} onClick={() => changeStatus(k)} sx={{ color: 'var(--text)' }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: c.color, mr: 1.5 }} />
                        {c.label}
                      </MenuItem>
                    ))}
                  </Menu>
                </>
              ) : (
                <>
                  <Typography variant="h6" sx={{ mb: 1, color: 'var(--text)' }}>Характеристики</Typography>
                  <Divider sx={{ mb: 1, borderColor: 'var(--border)' }} />
                  <Fact icon={<LocationOnIcon fontSize="small" />} label="Местоположение" value={v.location} />
                  <Fact icon={<SpeedIcon fontSize="small" />} label="Пробег" value={v.mileage.toLocaleString('ru-RU') + ' км'} />
                  <Fact icon={<InventoryIcon fontSize="small" />} label="Комплектация" value={v.equipment} />
                  <Fact icon={<DirectionsCarIcon fontSize="small" />} label="Опция" value={v.option} />
                  <Fact icon={<EventNoteIcon fontSize="small" />} label="Номер расписания" value={v.scheduleNumber} />
                  <Fact icon={<DirectionsCarIcon fontSize="small" />} label="Статус SAP" value={v.statusSap} />
                  <Fact icon={<Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: v.color, border: '1px solid var(--border-2)' }} />}
                    label="Цвет" value={v.colorName ? v.colorName + ' · ' + v.color : v.color} />
                  <Fact icon={<InventoryIcon fontSize="small" />} label="В архиве" value={v.archive ? 'Да' : 'Нет'} />
                </>
              )}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'var(--panel)', border: '1px solid var(--border-2)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              {tab === 'history' ? <HistoryIcon sx={{ color: 'var(--text-3)' }} />
                : tab === 'media' ? <ImageIcon sx={{ color: 'var(--text-3)' }} />
                : <CommentIcon sx={{ color: 'var(--text-3)' }} />}
              <Typography variant="h6" sx={{ color: 'var(--text)' }}>Журнал автомобиля</Typography>
            </Box>
            <Tabs value={tab} onChange={(_, x) => setTab(x)} variant="fullWidth"
              sx={{
                mb: 2,
                '& .MuiTab-root': { color: 'var(--text-2)', fontWeight: 700 },
                '& .Mui-selected': { color: 'var(--link)' },
              }}>
              <Tab value="comments" label={'Комментарии (' + counts.c + ')'} />
              <Tab value="media" label={'Фото и файлы (' + counts.m + ')'} />
              <Tab value="history" label={'История (' + counts.h + ')'} />
            </Tabs>

            {tab === 'comments' && (
              <Box sx={{ mb: 2.5, p: 2, border: '1px solid var(--border-2)', borderRadius: 3, bgcolor: 'var(--accent-soft)' }}>
                <TextField fullWidth multiline minRows={2} size="small" placeholder="Что изменилось? Например: обновлена оптика…"
                  value={text} onChange={e => setText(e.target.value)}
                  sx={{ mb: 1.5, '& .MuiInputBase-root': { color: 'var(--text)', bgcolor: 'var(--panel-2)' } }} />
                {(di.length > 0 || df.length > 0) && (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
                    {di.map(a => (
                      <Box key={a.id} sx={{ position: 'relative', width: 72, height: 72 }}>
                        <Box component="img" src={a.url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 1.5 }} />
                        <IconButton size="small" onClick={() => setAtt(p => p.filter(x => x.id !== a.id))}
                          sx={{ position: 'absolute', top: -8, right: -8, width: 22, height: 22, bgcolor: 'var(--panel-solid)', color: 'var(--text)', border: '1px solid var(--border)', '&:hover': { bgcolor: '#FF5C5C', color: '#fff' } }}>
                          <CloseIcon sx={{ fontSize: 14 }} />
                        </IconButton>
                      </Box>
                    ))}
                    {df.map(a => (
                      <Chip key={a.id} onDelete={() => setAtt(p => p.filter(x => x.id !== a.id))}
                        label={a.name + ' · ' + fb(a.size)} sx={{ color: '#b47600', bgcolor: 'rgba(245,166,35,0.15)' }} />
                    ))}
                  </Box>
                )}
                <input ref={pRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
                <input ref={fRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" multiple hidden onChange={onFiles} />
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button size="small" variant="outlined" startIcon={<AddPhotoAlternateIcon />}
                      onClick={() => pRef.current?.click()} sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>
                      {'Фото' + (di.length ? ' (' + di.length + ')' : '')}
                    </Button>
                    <Button size="small" variant="outlined" startIcon={<AttachFileIcon />}
                      onClick={() => fRef.current?.click()} sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>
                      {'Файл' + (df.length ? ' (' + df.length + ')' : '')}
                    </Button>
                  </Box>
                  <Button size="small" variant="contained" endIcon={<SendIcon />}
                    disabled={busy || (!text.trim() && !att.length)} onClick={addEntry}
                    sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700 }}>
                    Добавить запись
                  </Button>
                </Box>
              </Box>
            )}

            {visible.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5, color: 'var(--text-3)' }}>
                <Typography variant="body2">
                  {tab === 'media' ? 'Вложений пока нет.' : tab === 'history' ? 'История пока пуста.' : 'Комментариев нет.'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ maxHeight: 560, overflowY: 'auto', pr: 0.5 }}>
                {visible.map(en => (
                  <JournalEntry
                    key={en.id}
                    entry={en}
                    canModify={en.source === 'manual' && (en.author === user?.name || user?.role === 'ADMIN')}
                    onImage={(urls, i) => setViewer({ photos: urls, index: i })}
                    onDelete={delEntry}
                  />
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={!!viewer} onClose={() => setViewer(null)} maxWidth="lg" PaperProps={{ sx: { bgcolor: '#0B0D10' } }}>
        {viewer && (
          <Box sx={{ position: 'relative' }}>
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', p: 1.5, zIndex: 2 }}>
              <Chip label={(viewer.index + 1) + ' / ' + viewer.photos.length} size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff' }} />
              <IconButton onClick={() => setViewer(null)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.12)' }}>
                <CloseIcon />
              </IconButton>
            </Box>
            {viewer.photos.length > 1 && (
              <>
                <IconButton onClick={() => setViewer(x => x && { ...x, index: (x.index - 1 + x.photos.length) % x.photos.length })}
                  sx={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 2, color: '#fff', bgcolor: 'rgba(255,255,255,0.12)' }}>
                  <ChevronLeftIcon />
                </IconButton>
                <IconButton onClick={() => setViewer(x => x && { ...x, index: (x.index + 1) % x.photos.length })}
                  sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 2, color: '#fff', bgcolor: 'rgba(255,255,255,0.12)' }}>
                  <ChevronRightIcon />
                </IconButton>
              </>
            )}
            <Box component="img" src={viewer.photos[viewer.index]} alt=""
              sx={{ display: 'block', maxWidth: '90vw', maxHeight: '84vh', objectFit: 'contain', mx: 'auto' }} />
          </Box>
        )}
      </Dialog>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: 'var(--panel-solid)', border: '1px solid var(--border-2)' } }}>
        <DialogTitle sx={{ fontWeight: 800, color: 'var(--text)' }}>Редактировать данные</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0 }}>
            <Grid item xs={12}>
              <TextField fullWidth label="Местоположение" value={draft.location}
                onChange={e => setDraft(d => ({ ...d, location: e.target.value }))}
                InputProps={{ sx: { color: 'var(--text)' } }} InputLabelProps={{ sx: { color: 'var(--text-2)' } }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth type="number" label="Пробег, км" value={draft.mileage}
                onChange={e => setDraft(d => ({ ...d, mileage: e.target.value }))}
                InputProps={{ sx: { color: 'var(--text)' } }} InputLabelProps={{ sx: { color: 'var(--text-2)' } }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Комплектация" value={draft.equipment}
                onChange={e => setDraft(d => ({ ...d, equipment: e.target.value }))}
                InputProps={{ sx: { color: 'var(--text)' } }} InputLabelProps={{ sx: { color: 'var(--text-2)' } }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Номер расписания" value={draft.scheduleNumber}
                onChange={e => setDraft(d => ({ ...d, scheduleNumber: e.target.value }))}
                InputProps={{ sx: { color: 'var(--text)' } }} InputLabelProps={{ sx: { color: 'var(--text-2)' } }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Опция" value={draft.option}
                onChange={e => setDraft(d => ({ ...d, option: e.target.value }))}
                InputProps={{ sx: { color: 'var(--text)' } }} InputLabelProps={{ sx: { color: 'var(--text-2)' } }} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditOpen(false)} sx={{ color: 'var(--text-2)' }}>Отмена</Button>
          <Button variant="contained" onClick={save} sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700 }}>
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={5000} onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setSnack(null)}
          action={snack?.undo ? (
            <Button color="inherit" size="small" onClick={() => { snack.undo?.(); setSnack(null); }}>Отменить</Button>
          ) : undefined}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}