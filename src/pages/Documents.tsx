import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Chip, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useFleet } from '../store';
import { daysUntil, fmtDate, vehicleLabel } from '../domain';
import { EmptyState, PageHeader } from '../components/ui';
export default function Documents() {
  const { db } = useFleet();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const rows = useMemo(() => db.documents.map((d) => ({ d, v: db.vehicles.find((v) => v.id === d.vehicleId) })).filter(({ d, v }) => !q || d.docType.toLowerCase().includes(q.toLowerCase()) || d.docNumber.toLowerCase().includes(q.toLowerCase()) || (v && vehicleLabel(db, v).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (a.d.expiryDate || '9999').localeCompare(b.d.expiryDate || '9999')), [db, q]);
  return (
    <Box>
      <PageHeader title="Документы" subtitle="Полисы, ПТС и СТС с контролем сроков действия" />
      <TextField size="small" placeholder="Поиск по типу, номеру или автомобилю…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ mb: 2, width: { xs: '100%', sm: 380 } }} />
      {rows.length === 0 ? <EmptyState title="Документы не найдены" /> : (
        <Paper variant="outlined" sx={{ overflow: 'auto' }}>
          <Table size="small">
            <TableHead><TableRow><TableCell>Документ</TableCell><TableCell>Автомобиль</TableCell><TableCell>Выдан</TableCell><TableCell>Действует до</TableCell><TableCell>Статус</TableCell><TableCell>Файл</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.map(({ d, v }) => { const days = d.expiryDate ? daysUntil(d.expiryDate) : null; return (
                <TableRow key={d.id} hover sx={{ cursor: v ? 'pointer' : 'default' }} onClick={() => v && nav(`/vehicles/${v.id}`)}>
                  <TableCell><Typography fontWeight={800}>{d.docType}</Typography><Typography variant="caption" className="fh-mono">{d.docNumber}</Typography></TableCell>
                  <TableCell>{v ? `${vehicleLabel(db, v)} · ${v.licensePlate}` : '—'}</TableCell>
                  <TableCell>{fmtDate(d.issueDate)}</TableCell>
                  <TableCell>{d.expiryDate ? fmtDate(d.expiryDate) : 'бессрочно'}</TableCell>
                  <TableCell>{days === null ? <Chip size="small" label="Бессрочно" /> : days < 0 ? <Chip size="small" color="error" label={`Просрочен ${-days} дн.`} /> : days <= 30 ? <Chip size="small" color="warning" label={`Истекает через ${days} дн.`} /> : <Chip size="small" color="success" label="Действует" />}</TableCell>
                  <TableCell><Typography variant="caption" className="fh-mono">{d.fileKey}</Typography></TableCell>
                </TableRow> ); })}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
}
