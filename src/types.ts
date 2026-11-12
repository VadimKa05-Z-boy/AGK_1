export type VehicleStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_TEST' | 'IN_SERVICE' | 'WRITTEN_OFF';
export type AssignmentRole = 'DRIVER' | 'RESPONSIBLE' | 'ENGINEER';
export interface CarModel { id: string; make: string; model: string; }
export interface CarConfiguration { id: string; modelId: string; engine: string; engineVolumeCc: number; enginePowerKw: number; trim: string; color: string; }
export interface Vehicle { id: string; configurationId: string; vin: string; licensePlate: string; year: number; statusSap: string; status: VehicleStatus; currentParkingSpotId: string | null; location: string; currentMileageKm: number; lastUsedAt: string | null; createdAt: string; updatedAt: string; order: number; }
export interface Employee { id: string; fullName: string; position: string; department: string; email: string; }
export interface Assignment { id: string; vehicleId: string; employeeId: string; role: AssignmentRole; orderNumber: string; orderDate: string; startDate: string; endDate: string | null; }
export interface VehicleEvent { id: string; vehicleId: string; eventType: string; title: string; comment: string; eventDate: string; mileageKm: number; cost: number; contractor: string; }
export interface VehicleDocument { id: string; vehicleId: string; docType: string; docNumber: string; issueDate: string; expiryDate: string; fileKey: string; }
export interface ParkingLot { id: string; name: string; address: string; lat: number; lng: number; }
export interface ParkingSpot { id: string; lotId: string; name: string; row: string; lat: number; lng: number; }
export interface AuditEntry { id: string; entityType: string; entityId: string; action: string; summary: string; userId: string | null; at: string; }
export interface StatusChange { id: string; vehicleId: string; from: VehicleStatus | null; to: VehicleStatus; reason: string; userId: string; at: string; }
export type NotificationType = 'TO_DUE' | 'DOC_EXPIRING' | 'LONG_SERVICE' | 'RECENT_TRIP';
export interface FleetNotification { id: string; type: NotificationType; vehicleId: string; title: string; message: string; createdAt: string; severity: 'info' | 'warning' | 'error'; }
export interface SavedView { id: string; name: string; query: string; statuses: VehicleStatus[]; make: string; location: string; sort: string; }
export interface DB { vehicles: Vehicle[]; models: CarModel[]; configurations: CarConfiguration[]; employees: Employee[]; assignments: Assignment[]; events: VehicleEvent[]; documents: VehicleDocument[]; lots: ParkingLot[]; spots: ParkingSpot[]; audit: AuditEntry[]; statusHistory: StatusChange[]; savedViews: SavedView[]; readNotifications: string[]; }
