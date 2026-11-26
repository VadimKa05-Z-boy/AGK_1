import * as XLSX from 'xlsx';
import { COLOR_HEX } from '../data/vehicles';
import type { VehicleDto, ImportRow } from '../api/client';

export interface ParsedRow extends ImportRow { action: 'create' | 'update' }
export interface ParseResult { rows: ParsedRow[]; skipped: number; sheetName: string }

const norm = (v: unknown) =>
  String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');

type F = 'model' | 'option' | 'equipment' | 'vin' | 'statusSap' | 'status' | 'location'
  | 'mileage' | 'scheduleNumber' | 'historyText' | 'commentsText' | 'archive' | 'colorName';

const ALIASES: Record<string, F> = {
  'модель': 'model', 'model': 'model', 'вариант': 'option', 'configuration': 'option',
  'компл': 'equipment', 'комплектация': 'equipment', 'vin': 'vin', 'вин': 'vin',
  'статуспоsap': 'statusSap', 'статусsap': 'statusSap', 'статус': 'status', 'status': 'status',
  'местонахожение': 'location', 'местонахождение': 'location', 'location': 'location',
  'пробегкм': 'mileage', 'пробег': 'mileage', 'номерпографику': 'scheduleNumber',
  'историяпеределкиавто': 'historyText', 'история': 'historyText',
  'комментарии': 'commentsText', 'комментарий': 'commentsText',
  'архив': 'archive', 'цвет': 'colorName', 'color': 'colorName',
};

const STEMS: Array<[string, string]> = [
  ['серебр', 'серебристый'], ['бел', 'белый'], ['черн', 'чёрный'], ['красн', 'красный'],
  ['голуб', 'голубой'], ['син', 'синий'], ['зелен', 'зелёный'], ['желт', 'жёлтый'],
  ['оранжев', 'оранжевый'], ['коричнев', 'коричневый'], ['беж', 'бежевый'],
  ['фиолет', 'фиолетовый'], ['сер', 'серый'],
];
const FALLBACK = ['#ffffff', '#ee0606', '#aec1ff', '#070707', '#2eeb15'];

const canon = (w: string): string | null => {
  const s = w.toLowerCase().replace(/ё/g, 'е');
  for (const [st, n] of STEMS) if (s.includes(st)) return n;
  return null;
};
const byVin = (v: string) => {
  let h = 0;
  for (const c of v) h = (h + c.charCodeAt(0)) % 997;
  return FALLBACK[h % FALLBACK.length];
};
export const hexToColorName = (hex: string) =>
  Object.entries(COLOR_HEX).find(([, v]) => v.toLowerCase() === hex.toLowerCase())?.[0] ?? '';

export function extractColor(text: string) {
  let name: string | null = null;
  const words: string[] = [];
  for (const m of text.matchAll(/([а-яё]+)\s+цвета/gi)) {
    const c = canon(m[1]);
    if (c) { name = name ?? c; words.push(m[1]); }
  }
  let cleaned = text;
  for (const w of words) {
    cleaned = cleaned.replace(
      new RegExp('(?:автомобиль|авто|машина|кузов)?\\s*' + w + '\\s+цвета\\s*[,.;;]?\\s*', 'gi'), ' ');
  }
  cleaned = cleaned.split('\n')
    .map(l => l.replace(/^\s*[,.;]\s*/, '').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean)
    .map(l => l.charAt(0).toUpperCase() + l.slice(1))
    .join('\n');
  return { colorName: name, cleaned };
}

const cell = (r: unknown[], i?: number) => (i === undefined ? '' : String(r[i] ?? '').trim());

export async function parseVehicleFile(file: File, existing: VehicleDto[]): Promise<ParseResult> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('В файле нет листов.');
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' }) as unknown[][];

  let hi = -1, best = 0;
  let cols: Partial<Record<F, number>> = {};
  aoa.slice(0, 8).forEach((row, i) => {
    const map: Partial<Record<F, number>> = {};
    row.forEach((c, j) => { const f = ALIASES[norm(c)]; if (f && map[f] === undefined) map[f] = j; });
    const s = Object.keys(map).length;
    if (map.vin !== undefined && map.model !== undefined && s > best) { best = s; hi = i; cols = map; }
  });
  if (hi < 0 || best < 5) throw new Error('Не найдена шапка таблицы (Модель, VIN, Статус, Пробег…).');

  const rows: ParsedRow[] = [];
  let skipped = 0;
  for (let i = hi + 1; i < aoa.length; i++) {
    const r = aoa[i];
    const vin = cell(r, cols.vin).toUpperCase().replace(/\s/g, '');
    const model = cell(r, cols.model);
    if (!vin && !model) continue;
    if (!vin || !model) { skipped++; continue; }
    const mil = Number(cell(r, cols.mileage).replace(/\s/g, '').replace(',', '.'));
    const archive = /^(да|yes|true|1|\+|x|х)$/i.test(cell(r, cols.archive));
    const ex = extractColor(cell(r, cols.commentsText));
    const colName = canon(cell(r, cols.colorName)) || cell(r, cols.colorName);
    const colorName = colName || ex.colorName || '';
    const ev = existing.find(v => v.vin === vin);
    rows.push({
      vin, model,
      option: cell(r, cols.option), equipment: cell(r, cols.equipment),
      statusSap: cell(r, cols.statusSap), status: cell(r, cols.status) || 'НЗП',
      location: cell(r, cols.location), mileage: Number.isFinite(mil) ? mil : 0,
      scheduleNumber: cell(r, cols.scheduleNumber), archive, colorName,
      color: COLOR_HEX[colorName] ?? (ev?.color || byVin(vin)),
      historyText: cell(r, cols.historyText), commentsText: ex.cleaned,
      action: ev ? 'update' : 'create',
    });
  }
  if (!rows.length) throw new Error('Нет строк с заполненными VIN и Моделью.');
  return { rows, skipped, sheetName };
}

export function exportVehicles(list: VehicleDto[]) {
  const en = ['Model', 'Configuration', 'Equipment', 'VIN', 'SAP status', 'Status', 'Location',
    'Mileage, km', 'Schedule number', 'History', 'Comments', 'Archive', 'Color'];
  const ru = ['Модель', 'Вариант', 'Компл', 'VIN', 'Статус по Sap', 'Статус', 'Местонахождение',
    'Пробег, км', 'Номер по графику', 'История переделки авто', 'Комментарии', 'Архив', 'Цвет'];
  const rows = list.map(v => [
    v.model, v.option, v.equipment, v.vin, v.statusSap, v.status, v.location, v.mileage, v.scheduleNumber,
    v.entries.filter(e => e.kind === 'history').map(e => e.text).join('\n'),
    v.entries.filter(e => e.kind === 'comment').map(e => e.text).join('\n'),
    v.archive ? 'да' : '', v.colorName || hexToColorName(v.color),
  ]);
  const ws = XLSX.utils.aoa_to_sheet([en, ru, ...rows]);
  ws['!cols'] = [{ wch: 14 }, { wch: 38 }, { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 12 },
    { wch: 32 }, { wch: 12 }, { wch: 16 }, { wch: 60 }, { wch: 60 }, { wch: 8 }, { wch: 14 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, 'vehicles-' + new Date().toISOString().slice(0, 10) + '.xlsx');
}