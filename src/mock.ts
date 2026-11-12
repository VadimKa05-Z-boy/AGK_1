import type { DB } from './types';
const d = (days: number, h = 0) => new Date(Date.now() - days * 864e5 - h * 36e5).toISOString();
export function seed(): DB {
  return {
    models: [
      { id: 'm1', make: 'Toyota', model: 'Camry XV70' }, { id: 'm2', make: 'Toyota', model: 'RAV4 XA50' },
      { id: 'm3', make: 'BMW', model: 'X5 G05' }, { id: 'm4', make: 'КамАЗ', model: '65115' },
      { id: 'm5', make: 'ГАЗ', model: 'ГАЗель Next' }, { id: 'm6', make: 'УАЗ', model: 'Патриот' },
      { id: 'm7', make: 'Toyota', model: 'Land Cruiser 300' }, { id: 'm8', make: 'Lada', model: 'Vesta SW Cross' },
    ],
    configurations: [
      { id: 'c1', modelId: 'm1', engine: '2.5L бензин', engineVolumeCc: 2494, enginePowerKw: 150, trim: 'Элеганс', color: '#E8EAED' },
      { id: 'c2', modelId: 'm2', engine: '2.0L бензин', engineVolumeCc: 1987, enginePowerKw: 110, trim: 'Комфорт', color: '#2E6BFF' },
      { id: 'c3', modelId: 'm3', engine: '3.0L дизель', engineVolumeCc: 2993, enginePowerKw: 183, trim: 'xDrive30d', color: '#151A21' },
      { id: 'c4', modelId: 'm4', engine: '6.7L дизель', engineVolumeCc: 6700, enginePowerKw: 221, trim: 'Самосвал', color: '#FFB020' },
      { id: 'c5', modelId: 'm5', engine: '2.8L дизель', engineVolumeCc: 2781, enginePowerKw: 110, trim: 'Фургон', color: '#F2F3EF' },
      { id: 'c6', modelId: 'm6', engine: '2.7L бензин', engineVolumeCc: 2693, enginePowerKw: 110, trim: 'Экспедиция', color: '#1FA971' },
      { id: 'c7', modelId: 'm7', engine: '3.3L дизель', engineVolumeCc: 3346, enginePowerKw: 220, trim: 'Престиж', color: '#8A94A6' },
      { id: 'c8', modelId: 'm8', engine: '1.8L бензин', engineVolumeCc: 1774, enginePowerKw: 90, trim: 'SW Cross', color: '#E5484D' },
    ],
    employees: [
      { id: 'u1', fullName: 'Иванов Иван', position: 'Водитель', department: 'Транспортный отдел', email: 'ivanov@corp.local' },
      { id: 'u2', fullName: 'Петрова Анна', position: 'Инженер-испытатель', department: 'Испытательная лаборатория', email: 'petrova@corp.local' },
      { id: 'u3', fullName: 'Сидоров Олег', position: 'Механик', department: 'Сервисный центр', email: 'sidorov@corp.local' },
      { id: 'u4', fullName: 'Кузнецова Мария', position: 'Ответственный за парк', department: 'Транспортный отдел', email: 'kuznetsova@corp.local' },
    ],
    lots: [
      { id: 'l1', name: 'Парковка №1', address: 'Москва, ул. Примерная, 1', lat: 55.7558, lng: 37.6173 },
      { id: 'l2', name: 'Испытательный полигон', address: 'Московская обл., полигон «Север»', lat: 55.7021, lng: 37.531 },
      { id: 'l3', name: 'Сервисный центр', address: 'Москва, ул. Механиков, 8', lat: 55.7887, lng: 37.6744 },
    ],
    spots: [
      { id: 's1', lotId: 'l1', name: 'A-01', row: 'A', lat: 55.7559, lng: 37.6174 },
      { id: 's2', lotId: 'l1', name: 'A-02', row: 'A', lat: 55.7559, lng: 37.6179 },
      { id: 's3', lotId: 'l1', name: 'B-01', row: 'B', lat: 55.7556, lng: 37.6174 },
      { id: 's4', lotId: 'l1', name: 'B-02', row: 'B', lat: 55.7556, lng: 37.6179 },
      { id: 's5', lotId: 'l2', name: 'T-01', row: 'T', lat: 55.7022, lng: 37.5311 },
      { id: 's6', lotId: 'l2', name: 'T-02', row: 'T', lat: 55.7022, lng: 37.5316 },
      { id: 's7', lotId: 'l3', name: 'S-01', row: 'S', lat: 55.7888, lng: 37.6745 },
      { id: 's8', lotId: 'l3', name: 'S-02', row: 'S', lat: 55.7888, lng: 37.675 },
    ],
    vehicles: [
      { id: 'v1', configurationId: 'c1', vin: 'XTA21099081234567', licensePlate: 'А123ВС777', year: 2021, statusSap: '1000', status: 'AVAILABLE', currentParkingSpotId: 's1', location: 'Парковка №1', currentMileageKm: 45200, lastUsedAt: d(2), createdAt: d(400), updatedAt: d(2), order: 0 },
      { id: 'v2', configurationId: 'c2', vin: 'JTMW43FV00D123456', licensePlate: 'В456ОР777', year: 2022, statusSap: '1000', status: 'ASSIGNED', currentParkingSpotId: null, location: 'Рейс: Москва — Тверь', currentMileageKm: 31800, lastUsedAt: d(0, 3), createdAt: d(300), updatedAt: d(0, 3), order: 1 },
      { id: 'v3', configurationId: 'c3', vin: 'WBAJB01050C123456', licensePlate: 'Е789КХ777', year: 2023, statusSap: '2000', status: 'UNDER_TEST', currentParkingSpotId: 's5', location: 'Испытательный полигон', currentMileageKm: 12400, lastUsedAt: d(1), createdAt: d(200), updatedAt: d(1), order: 2 },
      { id: 'v4', configurationId: 'c4', vin: 'XTC651150R1234567', licensePlate: 'К012МН777', year: 2019, statusSap: '3000', status: 'IN_SERVICE', currentParkingSpotId: 's7', location: 'Сервисный центр', currentMileageKm: 187500, lastUsedAt: d(9), createdAt: d(900), updatedAt: d(9), order: 3 },
      { id: 'v5', configurationId: 'c5', vin: 'X96330200R1234567', licensePlate: 'М345РТ777', year: 2020, statusSap: '1000', status: 'AVAILABLE', currentParkingSpotId: 's2', location: 'Парковка №1', currentMileageKm: 78000, lastUsedAt: d(5), createdAt: d(700), updatedAt: d(5), order: 4 },
      { id: 'v6', configurationId: 'c6', vin: 'XTT316300R1234567', licensePlate: 'Н678СУ777', year: 2021, statusSap: '1000', status: 'ASSIGNED', currentParkingSpotId: null, location: 'Участок А', currentMileageKm: 54300, lastUsedAt: d(3), createdAt: d(500), updatedAt: d(3), order: 5 },
      { id: 'v7', configurationId: 'c7', vin: 'JTMHY05J004123456', licensePlate: 'О901АА777', year: 2018, statusSap: '4000', status: 'WRITTEN_OFF', currentParkingSpotId: null, location: 'Склад списания', currentMileageKm: 240000, lastUsedAt: d(200), createdAt: d(1200), updatedAt: d(150), order: 6 },
      { id: 'v8', configurationId: 'c8', vin: 'XTA218000L1234567', licensePlate: 'Р234ЕТ777', year: 2023, statusSap: '1000', status: 'AVAILABLE', currentParkingSpotId: 's3', location: 'Парковка №1', currentMileageKm: 14300, lastUsedAt: d(1), createdAt: d(150), updatedAt: d(1), order: 7 },
    ],
    assignments: [
      { id: 'a1', vehicleId: 'v2', employeeId: 'u1', role: 'DRIVER', orderNumber: '123-Т', orderDate: d(40), startDate: d(40), endDate: null },
      { id: 'a2', vehicleId: 'v6', employeeId: 'u1', role: 'DRIVER', orderNumber: '141-Т', orderDate: d(20), startDate: d(20), endDate: null },
      { id: 'a3', vehicleId: 'v3', employeeId: 'u2', role: 'ENGINEER', orderNumber: '88-И', orderDate: d(15), startDate: d(15), endDate: null },
      { id: 'a4', vehicleId: 'v1', employeeId: 'u4', role: 'RESPONSIBLE', orderNumber: '12-Т', orderDate: d(300), startDate: d(300), endDate: null },
      { id: 'a5', vehicleId: 'v4', employeeId: 'u3', role: 'RESPONSIBLE', orderNumber: '77-С', orderDate: d(9), startDate: d(9), endDate: null },
    ],
    events: [
      { id: 'e1', vehicleId: 'v1', eventType: 'ПЛАНОВОЕ_ТО', title: 'ТО-3: масло, свечи, колодки', comment: 'Заменены передние колодки, масло 5W-30.', eventDate: d(60), mileageKm: 44500, cost: 25000, contractor: 'Сервисный центр' },
      { id: 'e2', vehicleId: 'v1', eventType: 'ЗАМЕНА_ШИН', title: 'Сезонная замена шин', comment: 'Установлен зимний комплект.', eventDate: d(120), mileageKm: 41000, cost: 45000, contractor: 'Шиномонтаж №2' },
      { id: 'e3', vehicleId: 'v4', eventType: 'РЕМОНТ', title: 'Ремонт тормозной системы', comment: 'Замена суппорта, прокачка системы.', eventDate: d(9), mileageKm: 187400, cost: 68000, contractor: 'Сервисный центр' },
      { id: 'e4', vehicleId: 'v8', eventType: 'ПЛАНОВОЕ_ТО', title: 'ТО-1: обкатка', comment: 'Первое ТО после обкатки.', eventDate: d(140), mileageKm: 0, cost: 12000, contractor: 'Дилер Lada' },
      { id: 'e5', vehicleId: 'v3', eventType: 'ПЛАНОВОЕ_ТО', title: 'ТО-2', comment: 'Плановое обслуживание перед испытаниями.', eventDate: d(30), mileageKm: 11800, cost: 31000, contractor: 'Дилер BMW' },
      { id: 'e6', vehicleId: 'v5', eventType: 'ПЛАНОВОЕ_ТО', title: 'ТО-4', comment: 'Замена фильтров и масла.', eventDate: d(45), mileageKm: 76000, cost: 18000, contractor: 'Сервисный центр' },
    ],
    documents: [
      { id: 'd1', vehicleId: 'v1', docType: 'ОСАГО', docNumber: 'ХХХ 0123456789', issueDate: d(353), expiryDate: d(-12), fileKey: 'docs/v1-osago.pdf' },
      { id: 'd2', vehicleId: 'v1', docType: 'СТС', docNumber: '99 45 123456', issueDate: d(400), expiryDate: '', fileKey: 'docs/v1-sts.pdf' },
      { id: 'd3', vehicleId: 'v4', docType: 'ОСАГО', docNumber: 'РРР 0987654321', issueDate: d(400), expiryDate: d(20), fileKey: 'docs/v4-osago.pdf' },
      { id: 'd4', vehicleId: 'v3', docType: 'ПТС', docNumber: '77 УУ 456789', issueDate: d(200), expiryDate: '', fileKey: 'docs/v3-pts.pdf' },
      { id: 'd5', vehicleId: 'v8', docType: 'КАСКО', docNumber: 'К-2024-118', issueDate: d(150), expiryDate: d(215), fileKey: 'docs/v8-kasko.pdf' },
      { id: 'd6', vehicleId: 'v2', docType: 'ОСАГО', docNumber: 'ССС 0555123456', issueDate: d(100), expiryDate: d(265), fileKey: 'docs/v2-osago.pdf' },
    ],
    audit: [
      { id: 'g1', entityType: 'vehicle', entityId: 'v4', action: 'STATUS_CHANGE', summary: 'КамАЗ 65115: В работе → В сервисе', userId: 'u3', at: d(9) },
      { id: 'g2', entityType: 'vehicle', entityId: 'v3', action: 'STATUS_CHANGE', summary: 'BMW X5: На месте → На испытаниях', userId: 'u2', at: d(15) },
      { id: 'g3', entityType: 'vehicle', entityId: 'v8', action: 'CREATE', summary: 'Добавлен Lada Vesta SW Cross', userId: 'u4', at: d(150) },
      { id: 'g4', entityType: 'document', entityId: 'd1', action: 'UPDATE', summary: 'Обновлён полис ОСАГО для А123ВС777', userId: 'u4', at: d(30) },
    ],
    statusHistory: [
      { id: 'h1', vehicleId: 'v4', from: 'ASSIGNED', to: 'IN_SERVICE', reason: 'Неисправность тормозной системы', userId: 'u3', at: d(9) },
      { id: 'h2', vehicleId: 'v3', from: 'AVAILABLE', to: 'UNDER_TEST', reason: 'Программа испытаний №88', userId: 'u2', at: d(15) },
      { id: 'h3', vehicleId: 'v7', from: 'IN_SERVICE', to: 'WRITTEN_OFF', reason: 'Ремонт экономически нецелесообразен', userId: 'u4', at: d(150) },
      { id: 'h4', vehicleId: 'v2', from: 'AVAILABLE', to: 'ASSIGNED', reason: 'Приказ 123-Т', userId: 'u4', at: d(40) },
    ],
    savedViews: [
      { id: 'sv1', name: 'Готовы к выдаче', query: '', statuses: ['AVAILABLE'], make: 'all', location: 'all', sort: 'mileage' },
      { id: 'sv2', name: 'На испытаниях', query: '', statuses: ['UNDER_TEST'], make: 'all', location: 'all', sort: 'updated' },
    ],
    readNotifications: [],
  };
}
