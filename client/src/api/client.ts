export interface UserDto {
  id: number; name: string; role: 'ADMIN' | 'WORKER';
  status: 'PENDING' | 'ACTIVE' | 'BLOCKED';
  createdAt: string; lastSeen: string | null; online: boolean;
  avatar?: string;
}
export interface Att { id: string; kind: 'image' | 'file'; name: string; url: string; size?: number }
export interface EntryDto {
  id: string; kind: 'comment' | 'history'; source: 'excel' | 'manual' | 'system';
  text: string; author: string; createdAt: string; attachments: Att[];
}
export interface ZoneDto {
  id: string; name: string; kind: 'parking' | 'test';
  lat: number; lon: number; city: string; capacity: number;
}
export interface VehicleDto {
  id: string; vin: string; model: string; option: string; equipment: string;
  statusSap: string; status: string; location: string; mileage: number;
  scheduleNumber: string; archive: boolean; color: string; colorName?: string;
  zoneId: string; spot: string; photos: string[]; entries: EntryDto[];
}
export interface AuditEvent {
  id: number; ts: string; actor: string; actorRole: string;
  action: string; target: string | null; details: string | null;
}
export interface ImportRow {
  vin: string; model: string; option: string; equipment: string; statusSap: string;
  status: string; location: string; mileage: number; scheduleNumber: string;
  archive: boolean; colorName: string; color: string; historyText: string; commentsText: string;
}

export const getToken = () => localStorage.getItem('fleet.token');
export const setToken = (t: string | null) => {
  if (t) localStorage.setItem('fleet.token', t);
  else localStorage.removeItem('fleet.token');
};

async function req<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const t = getToken();
  if (t) headers.Authorization = 'Bearer ' + t;
  const res = await fetch(path, {
    method, headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let m = 'Ошибка ' + res.status;
    try { const j = await res.json(); m = j.message || m; } catch { /* ignore */ }
    throw new Error(m);
  }
  return res.json() as Promise<T>;
}

export const api = {
  register: (name: string, role: string, password: string) =>
    req<UserDto>('/api/auth/register', 'POST', { name, role, password }),
  login: (name: string, password: string) =>
    req<{ token: string; user: UserDto }>('/api/auth/login', 'POST', { name, password }),
  me: () => req<UserDto>('/api/auth/me'),
  logout: () => req<{ ok: boolean }>('/api/auth/logout', 'POST'),
  heartbeat: () => req<{ ok: boolean }>('/api/presence/heartbeat', 'POST'),
  online: () => req<UserDto[]>('/api/presence/online'),
  users: () => req<UserDto[]>('/api/admin/users'),
  patchUser: (id: number, p: { role?: string; status?: string }) =>
    req<UserDto>('/api/admin/users/' + id, 'PATCH', p),
  patchPassword: (id: number, password: string) =>
    req<{ ok: boolean }>('/api/admin/users/' + id + '/password', 'PATCH', { password }),
  deleteUser: (id: number) => req<{ ok: boolean }>('/api/admin/users/' + id, 'DELETE'),
  profile: () => req<any>('/api/profile'),
  patchProfile: (p: { name?: string; password?: string; avatar?: string }) =>
    req<any>('/api/profile', 'PATCH', p),
  audit: () => req<AuditEvent[]>('/api/audit'),
  zones: () => req<ZoneDto[]>('/api/zones'),
  vehicles: () => req<VehicleDto[]>('/api/vehicles'),
  vehicle: (id: string) => req<VehicleDto>('/api/vehicles/' + id),
  import: (rows: ImportRow[]) =>
    req<{ created: number; updated: number }>('/api/vehicles/import', 'POST', rows),
  patchVehicle: (id: string, p: Partial<VehicleDto>) =>
    req<VehicleDto>('/api/vehicles/' + id, 'PATCH', p),
  deleteVehicle: (id: string) => req<{ ok: boolean }>('/api/vehicles/' + id, 'DELETE'),
  addEntry: (id: string, e: { kind: string; source: string; text: string; author: string; attachments: Att[] }) =>
    req<VehicleDto>('/api/vehicles/' + id + '/entries', 'POST', e),
  deleteEntry: (id: string, eid: string) =>
    req<VehicleDto>('/api/vehicles/' + id + '/entries/' + eid, 'DELETE'),
};