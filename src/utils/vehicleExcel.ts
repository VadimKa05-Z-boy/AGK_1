// npm i xlsx
import * as XLSX from 'xlsx';
import { INITIAL_VEHICLES, COLOR_HEX } from '../data/vehicles';
import type { VehicleItem, VehicleEntry } from '../data/vehicles';

type RawField =
  | 'model' | 'option' | 'equipment' | 'vin' | 'statusSap' | 'status'
  | 'location' | 'mileage' | 'scheduleNumber' | 'historyText' | 'commentsText'
  | 'archive' | 'colorName';

export interface ParsedVehicleRow {
  vin: string;
  model: string;
  option: string;
  equipment: string;
  statusSap: string;
  status: string;
  location: string;
  mileage: number;
  scheduleNumber: string;
  archive: boolean;
  colorName: string;
  color: string;
  historyText: string;
  commentsText: string;
  action: 'create' | 'update';
}

export interface ParseResult {
  rows: ParsedVehicleRow[];
  skipped: number;
  sheetName: string;
}

const norm = (v: unknown) =>
  String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');

const ALIASES: Record<string, RawField> = {
  'модель': 'model', 'model': 'model',
  'вариант': 'option', 'configuration': 'option',
  'компл': 'equipment', 'комплектация': 'equipment', 'equipment': 'equipment',
  'vin': 'vin', 'вин': 'vin',
  'статуспоsap': 'statusSap', 'статусsap': 'statusSap', 'sapstatus': 'statusSap',
  'статус': 'status', 'status': 'status',
  'местонахожение': 'location', 'местонахождение': 'location', 'location': 'location',
  'пробегкм': 'mileage', 'пробег': 'mileage', 'mileagekm': 'mileage',
  'номерпографику': 'scheduleNumber', 'schedulenumber': 'scheduleNumber',
  'историяпеределкиавто': 'historyText', 'история': 'historyText', 'history': 'historyText',
  'комментарии': 'commentsText', 'комментарий': 'commentsText', 'comments': 'commentsText',
  'архив': 'archive', 'archive': 'archive',
  'цвет': 'colorName', 'color': 'colorName',
};

// Порядок важен: «серебр» проверяется раньше «сер»
const COLOR_STEMS: Array<[string, string]> = [
  ['серебр', 'серебристый'], ['бел', 'белый'], ['черн', 'чёрный'], ['красн', 'красный'],
  ['голуб', 'голубой'], ['син', 'синий'], ['зелен', 'зелёный'], ['желт', 'жёлтый'],
  ['оранжев', 'оранжевый'], ['коричнев', 'коричневый'], ['беж', 'бежевый'],
  ['фиолет', 'фиолетовый'], ['сер', 'серый'],
];

const FALLBACK_COLORS = ['#ffffff', '#ee0606', '#aec1ff', '#070707', '#2eeb15'];

const canonicalColor = (word: string): string | null => {
  const w = word.toLowerCase().replace(/ё/g, 'е');
  for (const [stem, name] of COLOR_STEMS) if (w.includes(stem)) return name;
  return null;
};

const colorByVin = (vin: string) => {
  let h = 0;
  for (const ch of vin) h = (h + ch.charCodeAt(0)) % 997;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
};

export const hexToColorName = (hex: string): string => {
  const found = Object.entries(COLOR_HEX).find(([, v]) => v.toLowerCase() === hex.toLowerCase());
  return found ? found[0] : '';
};

// Вытаскиваем «авто белого цвета» / «автомобиль черного цвета, …» в отдельное поле
export function extractColor(text: string): { colorName: string | null; cleaned: string } {
  let colorName: string | null = null;
  const words: string[] = [];
  for (const m of text.matchAll(/([а-яё]+)\s+цвета/gi)) {
    const canon = canonicalColor(m[1]);
    if (canon) {
      colorName = colorName ?? canon;
      words.push(m[1]);
    }
  }
  let cleaned = text;
  for (const w of words) {
    cleaned = cleaned.replace(
      new RegExp(`(?:автомобиль|авто|машина|кузов)?\\s*${w}\\s+цвета\\s*[,.;;]?\\s*`, 'gi'),
      ' ',
    );
  }
  cleaned = cleaned
    .split('\n')
    .map((l) => l.replace(/^\s*[,.;]\s*/, '').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean)
    .map((l) => l.charAt(0).toUpperCase() + l.slice(1))
    .join('\n');
  return { colorName, cleaned };
}

const cell = (row: unknown[], i?: number) => (i === undefined ? '' : String(row[i] ?? '').trim());

export async function parseVehicleFile(file: File): Promise<ParseResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('В файле нет листов.');
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' }) as unknown[][];

  // Шапка — строка с максимальным числом распознанных колонок (англ. строка сверху игнорируется)
  let headerIdx = -1;
  let cols: Partial<Record<RawField, number>> = {};
  let best = 0;
  aoa.slice(0, 8).forEach((row, i) => {
    const map: Partial<Record<RawField, number>> = {};
    row.forEach((c, j) => {
      const f = ALIASES[norm(c)];
      if (f && map[f] === undefined) map[f] = j;
    });
    const score = Object.keys(map).length;
    if (map.vin !== undefined && map.model !== undefined && score > best) {
      best = score; headerIdx = i; cols = map;
    }
  });
  if (headerIdx < 0 || best < 5) {
    throw new Error('Не найдена шапка таблицы. Ожидаются колонки: Модель, Вариант, Компл, VIN, Статус, Местонахождение, Пробег…');
  }

  const rows: ParsedVehicleRow[] = [];
  let skipped = 0;

  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const r = aoa[i];
    const vin = cell(r, cols.vin).toUpperCase().replace(/\s/g, '');
    const model = cell(r, cols.model);
    if (!vin && !model) continue;              // полностью пустая строка
    if (!vin || !model) { skipped++; continue; } // обрывок строки без VIN/модели

    const mileageRaw = cell(r, cols.mileage).replace(/\s/g, '').replace(',', '.');
    const mileage = Number(mileageRaw);
    const archive = /^(да|yes|true|1|\+|x|х)$/i.test(cell(r, cols.archive));
    const commentsRaw = cell(r, cols.commentsText);
    const ex = extractColor(commentsRaw);
    const colName = canonicalColor(cell(r, cols.colorName)) || cell(r, cols.colorName);
    const colorName = colName || ex.colorName || '';
    const existing = INITIAL_VEHICLES.find((v) => v.vin === vin);

    rows.push({
      vin,
      model,
      option: cell(r, cols.option),
      equipment: cell(r, cols.equipment),
      statusSap: cell(r, cols.statusSap),
      status: cell(r, cols.status) || 'НЗП',
      location: cell(r, cols.location),
      mileage: Number.isFinite(mileage) ? mileage : 0,
      scheduleNumber: cell(r, cols.scheduleNumber),
      archive,
      colorName,
      color: COLOR_HEX[colorName] ?? (existing?.color || colorByVin(vin)),
      historyText: cell(r, cols.historyText),
      commentsText: ex.cleaned,
      action: existing ? 'update' : 'create',
    });
  }

  if (rows.length === 0) throw new Error('В файле нет строк с заполненными VIN и Моделью.');
  return { rows, skipped, sheetName };
}

const excelEntry = (id: string, kind: 'comment' | 'history', text: string, now: string): VehicleEntry => ({
  id, kind, source: 'excel', text, author: 'Импорт Excel', createdAt: now, attachments: [],
});

export function applyImport(rows: ParsedVehicleRow[]): { created: number; updated: number } {
  let created = 0;
  let updated = 0;
  const now = new Date().toISOString();

  for (const r of rows) {
    const existing = INITIAL_VEHICLES.find((v) => v.vin === r.vin);
    if (existing) {
      const changes: string[] = [];
      if (existing.mileage !== r.mileage) changes.push(`пробег ${existing.mileage} → ${r.mileage} км`);
      if (existing.status !== r.status) changes.push(`статус «${existing.status}» → «${r.status}»`);
      if (existing.location !== r.location) changes.push(`местонахождение «${existing.location}» → «${r.location}»`);
      if (existing.statusSap !== r.statusSap) changes.push(`статус SAP «${existing.statusSap}» → «${r.statusSap}»`);
      if (existing.equipment !== r.equipment) changes.push(`комплектация «${existing.equipment}» → «${r.equipment}»`);
      if (existing.scheduleNumber !== r.scheduleNumber) changes.push(`номер по графику «${existing.scheduleNumber || '—'}» → «${r.scheduleNumber || '—'}»`);
      if (existing.archive !== r.archive) changes.push(r.archive ? 'переведён в архив' : 'убран из архива');

      existing.model = r.model;
      existing.option = r.option;
      existing.equipment = r.equipment;
      existing.statusSap = r.statusSap;
      existing.status = r.status;
      existing.location = r.location;
      existing.mileage = r.mileage;
      existing.scheduleNumber = r.scheduleNumber;
      existing.archive = r.archive;
      if (r.colorName) { existing.colorName = r.colorName; existing.color = r.color; }

      const add: VehicleEntry[] = [];
      if (r.commentsText && !existing.entries.some((e) => e.kind === 'comment' && e.source === 'excel' && e.text === r.commentsText)) {
        add.push(excelEntry(`${existing.id}-ec-${Date.now()}`, 'comment', r.commentsText, now));
      }
      if (r.historyText && !existing.entries.some((e) => e.kind === 'history' && e.source === 'excel' && e.text === r.historyText)) {
        add.push(excelEntry(`${existing.id}-eh-${Date.now()}`, 'history', r.historyText, now));
      }
      if (changes.length) {
        add.push({
          id: `${existing.id}-h-${Date.now()}`, kind: 'history', source: 'system',
          text: `Импорт Excel: ${changes.join('; ')}.`, author: 'Система', createdAt: now, attachments: [],
        });
      }
      existing.entries = [...add, ...existing.entries];
      updated++;
    } else {
      const id = `vin-${r.vin}`;
      const entries: VehicleEntry[] = [];
      if (r.commentsText) entries.push(excelEntry(`${id}-ec`, 'comment', r.commentsText, now));
      if (r.historyText) entries.push(excelEntry(`${id}-eh`, 'history', r.historyText, now));
      entries.push({
        id: `${id}-h0`, kind: 'history', source: 'system',
        text: 'Автомобиль добавлен импортом Excel.', author: 'Система', createdAt: now, attachments: [],
      });
      const vehicle: VehicleItem = {
        id, model: r.model, option: r.option, equipment: r.equipment, vin: r.vin,
        statusSap: r.statusSap, status: r.status, location: r.location, mileage: r.mileage,
        scheduleNumber: r.scheduleNumber, archive: r.archive,
        color: r.color, colorName: r.colorName || hexToColorName(r.color),
        photos: [], entries,
      };
      INITIAL_VEHICLES.push(vehicle);
      created++;
    }
  }
  return { created, updated };
}

// Экспорт в том же формате (две шапки + отдельная колонка «Цвет») — файл можно импортировать обратно
export function exportVehicles(list: VehicleItem[]) {
  const headerEn = ['Model', 'Configuration', 'Equipment', 'VIN', 'SAP status', 'Status', 'Location', 'Mileage, km', 'Schedule number', 'History', 'Comments', 'Archive', 'Color'];
  const headerRu = ['Модель', 'Вариант', 'Компл', 'VIN', 'Статус по Sap', 'Статус', 'Местонахождение', 'Пробег, км', 'Номер по графику', 'История переделки авто', 'Комментарии', 'Архив', 'Цвет'];
  const rows = list.map((v) => [
    v.model,
    v.option,
    v.equipment,
    v.vin,
    v.statusSap,
    v.status,
    v.location,
    v.mileage,
    v.scheduleNumber,
    v.entries.filter((e) => e.kind === 'history').map((e) => e.text).join('\n'),
    v.entries.filter((e) => e.kind === 'comment').map((e) => e.text).join('\n'),
    v.archive ? 'да' : '',
    v.colorName || hexToColorName(v.color),
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headerEn, headerRu, ...rows]);
  ws['!cols'] = [
    { wch: 14 }, { wch: 38 }, { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 12 },
    { wch: 32 }, { wch: 12 }, { wch: 16 }, { wch: 60 }, { wch: 60 }, { wch: 8 }, { wch: 14 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, `vehicles-${new Date().toISOString().slice(0, 10)}.xlsx`);
}