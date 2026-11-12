import type { DB, FleetNotification, Vehicle, VehicleStatus } from './types';
export const STATUSES: VehicleStatus[] = ['AVAILABLE', 'ASSIGNED', 'UNDER_TEST', 'IN_SERVICE', 'WRITTEN_OFF'];
export const STATUS_META: Record<VehicleStatus, { label: string; color: string; soft: string }> = {
  AVAILABLE: { label: 'На месте', color: '#1FA971', soft: 'rgba(31,169,113,0.12)' },
  ASSIGNED: { label: 'В работе', color: '#2E6BFF', soft: 'rgba(46,107,255,0.12)' },
  UNDER_TEST: { label: 'На испытаниях', color: '#8B5CF6', soft: 'rgba(139,92,246,0.12)' },
  IN_SERVICE: { label: 'В сервисе', color: '#FFB020', soft: 'rgba(255,176,32,0.16)' },
  WRITTEN_OFF: { label: 'Списан', color: '#8A94A6', soft: 'rgba(138,148,166,0.14)' },
};
const TRANSITIONS: Record<VehicleStatus, VehicleStatus[]> = {
  AVAILABLE: ['ASSIGNED', 'UNDER_TEST', 'IN_SERVICE', 'WRITTEN_OFF'],
  ASSIGNED: ['AVAILABLE', 'IN_SERVICE', 'WRITTEN_OFF'],
  UNDER_TEST: ['AVAILABLE', 'IN_SERVICE', 'WRITTEN_OFF'],
  IN_SERVICE: ['AVAILABLE', 'WRITTEN_OFF'],
  WRITTEN_OFF: [],
};
export const canTransition = (from: VehicleStatus, to: VehicleStatus) => TRANSITIONS[from].includes(to);
export const allowedTransitions = (from: VehicleStatus) => TRANSITIONS[from];
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const fmtKm = (n: number) => n.toLocaleString('ru-RU') + ' км';
export const fmtMoney = (n: number) => n.toLocaleString('ru-RU') + ' ₽';
export const fmtDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
export function vehicleLabel(db: DB, v: Vehicle) { const c = db.configurations.find((x) => x.id === v.configurationId); const m = c ? db.models.find((x) => x.id === c.modelId) : undefined; return m ? `${m.make} ${m.model}` : 'Неизвестная модель'; }
export function vehicleConfig(db: DB, v: Vehicle) { return db.configurations.find((x) => x.id === v.configurationId); }
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) { const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180; const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2; return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 10) / 10; }
export function generateNotifications(db: DB): FleetNotification[] {
  const out: FleetNotification[] = []; const now = Date.now();
  for (const v of db.vehicles) {
    if (v.status === 'WRITTEN_OFF') continue;
    const label = vehicleLabel(db, v);
    const tos = db.events.filter((e) => e.vehicleId === v.id && e.eventType.includes('ТО'));
    const lastTo = tos.sort((a, b) => b.mileageKm - a.mileageKm)[0];
    if (lastTo && v.currentMileageKm - lastTo.mileageKm >= 13500) out.push({ id: `to:${v.id}`, type: 'TO_DUE', vehicleId: v.id, severity: 'warning', title: 'Скоро ТО', createdAt: new Date(now - 36e5).toISOString(), message: `${label} (${v.licensePlate}): пробег после последнего ТО — ${fmtKm(v.currentMileageKm - lastTo.mileageKm)}. Пора планировать обслуживание.` });
    for (const d of db.documents.filter((x) => x.vehicleId === v.id && x.expiryDate)) { const days = daysUntil(d.expiryDate); if (days <= 30) out.push({ id: `doc:${d.id}`, type: 'DOC_EXPIRING', vehicleId: v.id, severity: days < 0 ? 'error' : 'warning', title: days < 0 ? 'Документ просрочен' : 'Истекает документ', createdAt: new Date(now - 72e5).toISOString(), message: `${label}: ${d.docType} №${d.docNumber} ${days < 0 ? `просрочен на ${-days} дн.` : `истекает через ${days} дн.`}` }); }
    if (v.status === 'IN_SERVICE') { const enter = db.statusHistory.filter((s) => s.vehicleId === v.id && s.to === 'IN_SERVICE').sort((a, b) => b.at.localeCompare(a.at))[0]; if (enter && (now - new Date(enter.at).getTime()) / 864e5 > 5) out.push({ id: `svc:${v.id}`, type: 'LONG_SERVICE', vehicleId: v.id, severity: 'warning', title: 'Долгий простой в сервисе', createdAt: enter.at, message: `${label} находится в сервисе больше 5 дней. Уточните статус работ у подрядчика.` }); }
    if (v.status === 'ASSIGNED' && v.lastUsedAt && (now - new Date(v.lastUsedAt).getTime()) / 864e5 <= 14) out.push({ id: `trip:${v.id}`, type: 'RECENT_TRIP', vehicleId: v.id, severity: 'info', title: 'Недавняя поездка', createdAt: v.lastUsedAt, message: `${label} (${v.licensePlate}) использовался ${fmtDate(v.lastUsedAt)}. Текущий пробег: ${fmtKm(v.currentMileageKm)}.` });
  }
  const rank = { error: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || b.createdAt.localeCompare(a.createdAt));
}
