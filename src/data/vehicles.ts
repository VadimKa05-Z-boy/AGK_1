export type EntryKind = 'comment' | 'history';
export type EntrySource = 'excel' | 'manual' | 'system';

export interface VehicleAttachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  url: string;
  size?: number;
}

export interface VehicleEntry {
  id: string;
  kind: EntryKind;
  source: EntrySource;
  text: string;
  author: string;
  createdAt: string;
  attachments: VehicleAttachment[];
}

export interface VehicleItem {
  id: string;
  model: string;
  option: string;
  equipment: string;
  vin: string;
  statusSap: string;
  status: string;
  location: string;
  mileage: number;
  scheduleNumber: string;
  archive: boolean;
  color: string;
  colorName?: string;
  photos: string[];
  entries: VehicleEntry[];
}

export const COLOR_HEX: Record<string, string> = {
  'белый': '#ffffff',
  'чёрный': '#070707',
  'красный': '#ee0606',
  'синий': '#2E6BFF',
  'голубой': '#aec1ff',
  'зелёный': '#2eeb15',
  'серый': '#8A94A6',
  'серебристый': '#C7CBD4',
  'жёлтый': '#F5C518',
  'оранжевый': '#FF7A1A',
  'коричневый': '#7A4A21',
  'бежевый': '#D9C7A7',
  'фиолетовый': '#7B3FF2',
};

const shot = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const doc = (id: string, name: string, content: string, mime = 'text/plain'): VehicleAttachment => ({
  id,
  kind: 'file',
  name,
  url: `data:${mime};charset=utf-8,${encodeURIComponent(content)}`,
  size: new Blob([content]).size,
});

const baseEntries = (p: string): VehicleEntry[] => [
  {
    id: `${p}-h1`,
    kind: 'history',
    source: 'system',
    text: 'Автомобиль получен с линии и поставлен на парковку QC.',
    author: 'Система',
    createdAt: '2026-11-10T09:00:00',
    attachments: [],
  },
  {
    id: `${p}-e1`,
    kind: 'comment',
    source: 'excel',
    text: 'Имеет повреждения на крышке багажника (не критично); Бланк проверки пройден; На испытания в Беларусь.',
    author: 'Импорт Excel',
    createdAt: '2026-11-12T14:30:00',
    attachments: [
      doc(`${p}-f1`, 'Бланк_проверки_QC.txt', `БЛАНК ПРОВЕРКИ QC\nVIN-строка: ${p}\nДата: 12.11.2026\nРезультат: пройден\nЗамечания: повреждение крышки багажника (не критично)\nПодпись: инспектор QC`),
    ],
  },
];

export const INITIAL_VEHICLES: VehicleItem[] = [
  {
    id: '1', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate',
    vin: 'XTA21099081234567', statusSap: 'DRV', status: 'НЗП',
    location: 'Республика Беларусь / испытания', mileage: 15, scheduleNumber: 'SCH-0117',
    archive: false, color: '#ffffff', colorName: 'белый',
    photos: [
      shot('photo-1503376763036-066120622c74'),
      shot('photo-1494976388531-d1058494cdd8'),
      shot('photo-1552519507-da3b142c6e3d'),
      shot('photo-1542362567-b07e54358753'),
      shot('photo-1486262715619-67b85e0b08d3'),
      shot('photo-1502877338535-766e1452684a'),
    ],
    entries: [
      {
        id: '1-c2',
        kind: 'comment',
        source: 'manual',
        text: 'Обновлена оптика: заменены передние фары и противотуманки, установлены светодиодные модули. Проверка света на стенде — без замечаний.',
        author: 'Иван Механик',
        createdAt: '2026-11-20T11:15:00',
        attachments: [
          { id: '1-a1', kind: 'image', name: 'optika-front-01.jpg', url: shot('photo-1486262715619-67b85e0b08d3', 1200) },
          { id: '1-a2', kind: 'image', name: 'optika-front-02.jpg', url: shot('photo-1492144534655-ae79c964c9d7', 1200) },
          { id: '1-a3', kind: 'image', name: 'optika-stend.jpg', url: shot('photo-1503376763036-066120622c74', 1200) },
          { id: '1-a4', kind: 'image', name: 'optika-detail.jpg', url: shot('photo-1542362567-b07e54358753', 1200) },
          { id: '1-a5', kind: 'image', name: 'optika-result.jpg', url: shot('photo-1552519507-da3b142c6e3d', 1200) },
        ],
      },
      {
        id: '1-h2',
        kind: 'history',
        source: 'system',
        text: 'Импорт Excel: пробег 0 → 15 км. Автомобиль отправлен на испытания в Беларусь.',
        author: 'Система',
        createdAt: '2026-11-14T08:05:00',
        attachments: [],
      },
      ...baseEntries('1'),
    ],
  },
  {
    id: '2', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate',
    vin: 'XTA21099081234568', statusSap: 'DRV', status: 'В работе',
    location: 'НАМИ / испытания', mileage: 3002, scheduleNumber: 'SCH-0118',
    archive: false, color: '#ee0606', colorName: 'красный',
    photos: [
      shot('photo-1494976388531-d1058494cdd8'),
      shot('photo-1549317661-bd32c8ce0db2'),
      shot('photo-1583121274602-3e2820c69888'),
      shot('photo-1502877338535-766e1452684a'),
      shot('photo-1492144534655-ae79c964c9d7'),
    ],
    entries: [
      {
        id: '2-c2',
        kind: 'comment',
        source: 'manual',
        text: 'После пробега по НАМИ: скол на лобовом стекле, оформлен акт дефектовки. Стекло под замену по гарантии.',
        author: 'Пётр Инженеров',
        createdAt: '2026-11-19T16:40:00',
        attachments: [
          { id: '2-a1', kind: 'image', name: 'skol-lobovogo.jpg', url: shot('photo-1511919884226-fd3cad34687c', 1200) },
          doc('2-f2', 'Акт_дефектовки_НАМИ.csv', 'Номер;Дата;Узел;Дефект;Решение\nAD-2214;19.11.2026;Лобовое стекло;Скол 12 мм;Замена по гарантии\n', 'text/csv'),
        ],
      },
      {
        id: '2-h2',
        kind: 'history',
        source: 'system',
        text: 'Импорт Excel: пробег 15 → 3002 км. Статус изменён: «НЗП» → «В работе».',
        author: 'Система',
        createdAt: '2026-11-18T08:00:00',
        attachments: [],
      },
      ...baseEntries('2'),
    ],
  },
  {
    id: '3', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate',
    vin: 'XTA21099081234569', statusSap: 'DRV', status: 'НЗП',
    location: 'НАМИ / испытания', mileage: 15, scheduleNumber: '',
    archive: false, color: '#aec1ff', colorName: 'голубой',
    photos: [
      shot('photo-1552519507-da3b142c6e3d'),
      shot('photo-1605559424843-9e4c228bf1c2'),
      shot('photo-1511919884226-fd3cad34687c'),
      shot('photo-1542362567-b07e54358753'),
      shot('photo-1503376763036-066120622c74'),
    ],
    entries: baseEntries('3'),
  },
  {
    id: '4', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate',
    vin: 'XTA21099081234570', statusSap: 'DRV', status: 'НЗП',
    location: 'Бронницы / испытания', mileage: 0, scheduleNumber: '',
    archive: false, color: '#070707', colorName: 'чёрный',
    photos: [
      shot('photo-1583121274602-3e2820c69888'),
      shot('photo-1486262715619-67b85e0b08d3'),
      shot('photo-1492144534655-ae79c964c9d7'),
      shot('photo-1549317661-bd32c8ce0db2'),
      shot('photo-1511919884226-fd3cad34687c'),
    ],
    entries: baseEntries('4'),
  },
  {
    id: '5', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate',
    vin: 'XTA21099081234571', statusSap: 'DRV', status: 'Списан',
    location: 'Калуга / наша парковка', mileage: 0, scheduleNumber: 'SCH-0121',
    archive: true, color: '#2eeb15', colorName: 'зелёный',
    photos: [
      shot('photo-1549317661-bd32c8ce0db2'),
      shot('photo-1502877338535-766e1452684a'),
      shot('photo-1605559424843-9e4c228bf1c2'),
      shot('photo-1552519507-da3b142c6e3d'),
      shot('photo-1486262715619-67b85e0b08d3'),
    ],
    entries: [
      {
        id: '5-h2',
        kind: 'history',
        source: 'system',
        text: 'Статус изменён: «НЗП» → «Списан». Автомобиль переведён в архив.',
        author: 'Система',
        createdAt: '2026-11-21T10:12:00',
        attachments: [],
      },
      ...baseEntries('5'),
    ],
  },
];

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  'НЗП': { label: 'НЗП', color: '#2E6BFF', bg: 'rgba(46,107,255,0.1)' },
  'В работе': { label: 'В работе', color: '#1FA971', bg: 'rgba(31,169,113,0.1)' },
  'Списан': { label: 'Списан', color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' },
};

export const getStatus = (status: string) =>
  STATUS_CONFIG[status] || { label: status, color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' };

export const getCarIconColor = (color: string) =>
  ['#ffffff', '#fff', '#ffffff00'].includes(color.toLowerCase())
    ? 'rgba(0,0,0,0.12)'
    : 'rgba(255,255,255,0.3)';