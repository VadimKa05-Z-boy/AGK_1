import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CarConfiguration, CarModel, DB, SavedView, Vehicle, VehicleStatus } from './types';
import { seed } from './mock';
import { canTransition, uid, vehicleLabel } from './domain';
const KEY = 'fleethub-db-v2';
export interface VehicleExtras { model?: CarModel; config?: CarConfiguration; }
interface Snack { message: string; undoable: boolean; }
interface FleetApi {
  db: DB; snack: Snack | null; closeSnack: () => void; undo: () => void; resetDemo: () => void;
  upsertVehicle: (v: Vehicle, isNew: boolean, extras?: VehicleExtras) => void;
  bulkUpsert: (list: ({ vehicle: Vehicle; isNew: boolean } & VehicleExtras)[]) => void;
  deleteVehicles: (ids: string[]) => void;
  changeStatus: (ids: string[], to: VehicleStatus, reason: string) => { changed: number; skipped: number };
  reorder: (dragId: string, overId: string) => void;
  markRead: (id: string) => void; markAllRead: (ids: string[]) => void;
  saveView: (v: SavedView) => void; deleteView: (id: string) => void;
}
const Ctx = createContext<FleetApi | null>(null);
function load(): DB { try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as DB; } catch { /* ignore */ } return seed(); }
export function FleetProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load);
  const [snack, setSnack] = useState<Snack | null>(null);
  const snapshot = useRef<DB | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(db)); }, [db]);
  const api = useMemo<FleetApi>(() => {
    const pushAudit = (d: DB, entityType: string, entityId: string, action: string, summary: string) => { d.audit.unshift({ id: uid(), entityType, entityId, action, summary, userId: 'u4', at: new Date().toISOString() }); };
    const commit = (fn: (d: DB) => void, message: string, undoable = false) => { setDb((prev) => { if (undoable) snapshot.current = structuredClone(prev); const next = structuredClone(prev); fn(next); return next; }); setSnack({ message, undoable }); };
    const addExtras = (d: DB, e?: VehicleExtras) => { if (e?.model && !d.models.some((m) => m.id === e.model!.id)) d.models.push(e.model); if (e?.config && !d.configurations.some((c) => c.id === e.config!.id)) d.configurations.push(e.config); };
    const applyStatus = (d: DB, v: Vehicle, to: VehicleStatus, reason: string) => {
      const from = v.status; v.status = to; v.updatedAt = new Date().toISOString();
      if (to === 'WRITTEN_OFF' || (from === 'ASSIGNED' && to === 'AVAILABLE')) d.assignments.forEach((a) => { if (a.vehicleId === v.id && !a.endDate && a.role === 'DRIVER') a.endDate = new Date().toISOString(); });
      if (to === 'IN_SERVICE') d.events.unshift({ id: uid(), vehicleId: v.id, eventType: 'РЕМОНТ', title: 'Заявка на сервис', comment: reason, eventDate: new Date().toISOString(), mileageKm: v.currentMileageKm, cost: 0, contractor: 'Сервисный центр' });
      d.statusHistory.unshift({ id: uid(), vehicleId: v.id, from, to, reason, userId: 'u4', at: new Date().toISOString() });
      pushAudit(d, 'vehicle', v.id, 'STATUS_CHANGE', `${vehicleLabel(d, v)}: ${from} → ${to}`);
    };
    return {
      db, snack,
      closeSnack: () => setSnack(null),
      undo: () => { if (snapshot.current) { setDb(snapshot.current); snapshot.current = null; } setSnack(null); },
      resetDemo: () => { setDb(seed()); setSnack({ message: 'Демо-данные восстановлены', undoable: false }); },
      upsertVehicle: (v, isNew, extras) => commit((d) => { addExtras(d, extras); if (isNew) { v.order = d.vehicles.length; d.vehicles.push(v); pushAudit(d, 'vehicle', v.id, 'CREATE', `Добавлен ${vehicleLabel(d, v)} (${v.licensePlate})`); } else { const i = d.vehicles.findIndex((x) => x.id === v.id); if (i >= 0) { d.vehicles[i] = { ...v, updatedAt: new Date().toISOString() }; pushAudit(d, 'vehicle', v.id, 'UPDATE', `Обновлён ${vehicleLabel(d, v)}`); } } }, isNew ? 'Автомобиль добавлен' : 'Изменения сохранены'),
      bulkUpsert: (list) => commit((d) => { for (const item of list) { addExtras(d, item); if (item.isNew) { item.vehicle.order = d.vehicles.length; d.vehicles.push(item.vehicle); } else { const i = d.vehicles.findIndex((x) => x.id === item.vehicle.id); if (i >= 0) d.vehicles[i] = item.vehicle; } } pushAudit(d, 'vehicle', 'batch', 'IMPORT', `Импорт из Excel: ${list.length} записей`); }, `Импортировано записей: ${list.length}`),
      deleteVehicles: (ids) => commit((d) => { d.vehicles = d.vehicles.filter((v) => !ids.includes(v.id)); d.assignments = d.assignments.filter((a) => !ids.includes(a.vehicleId)); d.events = d.events.filter((e) => !ids.includes(e.vehicleId)); d.documents = d.documents.filter((x) => !ids.includes(x.vehicleId)); pushAudit(d, 'vehicle', ids.join(','), 'DELETE', `Удалено автомобилей: ${ids.length}`); }, `Удалено: ${ids.length}`, true),
      changeStatus: (ids, to, reason) => { const eligible = ids.filter((id) => { const v = db.vehicles.find((x) => x.id === id); return v && canTransition(v.status, to); }); const skipped = ids.length - eligible.length; commit((d) => { for (const id of eligible) { const v = d.vehicles.find((x) => x.id === id); if (v) applyStatus(d, v, to, reason); } }, `Статус обновлён: ${eligible.length}${skipped ? `, пропущено (FSM): ${skipped}` : ''}`, true); return { changed: eligible.length, skipped }; },
      reorder: (dragId, overId) => commit((d) => { const arr = [...d.vehicles].sort((a, b) => a.order - b.order); const from = arr.findIndex((v) => v.id === dragId); const to = arr.findIndex((v) => v.id === overId); if (from < 0 || to < 0) return; const [moved] = arr.splice(from, 1); arr.splice(to, 0, moved); arr.forEach((v, i) => { const t = d.vehicles.find((x) => x.id === v.id); if (t) t.order = i; }); }, 'Порядок карточек обновлён'),
      markRead: (id) => setDb((p) => ({ ...p, readNotifications: [...new Set([...p.readNotifications, id])] })),
      markAllRead: (ids) => setDb((p) => ({ ...p, readNotifications: [...new Set([...p.readNotifications, ...ids])] })),
      saveView: (v) => commit((d) => { d.savedViews.push(v); }, `Вид «${v.name}» сохранён`),
      deleteView: (id) => commit((d) => { d.savedViews = d.savedViews.filter((x) => x.id !== id); }, 'Вид удалён'),
    };
  }, [db]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
export function useFleet() { const ctx = useContext(Ctx); if (!ctx) throw new Error('useFleet must be used within FleetProvider'); return ctx; }
