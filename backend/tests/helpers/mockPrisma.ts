import { vi } from 'vitest';
import { randomUUID } from 'crypto';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'SHIPPER' | 'DRIVER' | 'FLEET_MANAGER' | 'COMPANY_ADMIN' | 'PLATFORM_ADMIN';
  accountType: 'INDIVIDUAL' | 'COMPANY';
  verificationStatus: 'NOT_SUBMITTED' | 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'CORRECTION_REQUIRED' | 'REJECTED';
  cityHub?: string | null;
  avatarUrl?: string | null;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockCompany {
  id: string;
  legalName: string;
  businessType: string;
  gstin: string;
  registeredAddress: string;
  fleetSize?: number | null;
  adminId: string;
  verificationStatus: 'NOT_SUBMITTED' | 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'CORRECTION_REQUIRED' | 'REJECTED';
  createdAt: Date;
  updatedAt: Date;
}

export interface MockMembership {
  id: string;
  userId: string;
  companyId: string;
  role: 'ADMIN' | 'DISPATCHER' | 'FLEET_MANAGER' | 'DRIVER' | 'MEMBER';
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  joinedAt: Date;
  updatedAt: Date;
}

export interface MockInvitation {
  id: string;
  code: string;
  companyId: string;
  role: 'ADMIN' | 'DISPATCHER' | 'FLEET_MANAGER' | 'DRIVER' | 'MEMBER';
  createdById: string;
  invitedEmail?: string | null;
  expiresAt: Date;
  used: boolean;
  usedById?: string | null;
  usedAt?: Date | null;
  createdAt: Date;
}

export interface MockVerificationDocument {
  id: string;
  category: 'INDIVIDUAL' | 'COMPANY';
  type: string;
  s3Key: string;
  s3Bucket: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  status: 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED';
  version: number;
  reviewRemarks?: string | null;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  userId?: string | null;
  companyId?: string | null;
  uploadedById: string;
  reviewedById?: string | null;
}

export interface MockVerificationAuditLog {
  id: string;
  entityType: 'INDIVIDUAL' | 'COMPANY';
  entityId: string;
  previousStatus: string;
  newStatus: string;
  remarks?: string | null;
  performedById: string;
  createdAt: Date;
}

export interface MockShipment {
  id: string;
  shipmentNumber: string;
  title?: string | null;
  goodsDescription: string;
  category: string;
  status: string;
  pickupAddress: string;
  pickupCity: string;
  pickupState?: string | null;
  pickupPincode?: string | null;
  pickupLat: number;
  pickupLng: number;
  pickupContactName: string;
  pickupContactPhone: string;
  pickupWindowStart: Date;
  pickupWindowEnd: Date;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryState?: string | null;
  deliveryPincode?: string | null;
  deliveryLat: number;
  deliveryLng: number;
  deliveryContactName: string;
  deliveryContactPhone: string;
  deliveryWindowStart?: Date | null;
  deliveryWindowEnd: Date;
  weightKg: number;
  quantity?: number | null;
  volumeCbm?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  requiredTruckType: string;
  requiredCapacityTonnes?: number | null;
  specialInstructions?: string | null;
  fragile: boolean;
  requiresTemperatureControl: boolean;
  temperatureMin?: number | null;
  temperatureMax?: number | null;
  estimatedPrice?: number | null;
  currency: string;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  shipperId: string;
  companyId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockTruck {
  id: string;
  registrationNumber: string;
  truckType: string;
  capacityTonnes: number;
  availableCapacityTonnes: number;
  volumeCapacityCbm?: number | null;
  lengthMeters?: number | null;
  widthMeters?: number | null;
  heightMeters?: number | null;
  status: string;
  currentCity: string;
  currentState?: string | null;
  currentLat: number;
  currentLng: number;
  destinationCity?: string | null;
  destinationLat?: number | null;
  destinationLng?: number | null;
  availableFrom: Date;
  availableUntil?: Date | null;
  hasRefrigeration: boolean;
  hasLiftgate: boolean;
  hasGpsTracking: boolean;
  hazmatCertified: boolean;
  temperatureMin?: number | null;
  temperatureMax?: number | null;
  driverName?: string | null;
  driverPhone?: string | null;
  ownerId?: string | null;
  companyId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockBooking {
  id: string;
  bookingNumber: string;
  shipmentId: string;
  truckId: string;
  shipperId: string;
  carrierCompanyId: string | null;
  carrierUserId: string | null;
  status: string;
  agreedPrice: number | null;
  currency: string;
  notes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  cancelledById: string | null;
  tripId: string | null;
  acceptedAt: Date | null;
  confirmedAt: Date | null;
  rejectedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockTrip {
  id: string;
  tripNumber: string;
  truckId: string;
  driverId: string | null;
  companyId: string | null;
  creatorId: string;
  status: string;
  plannedDeparture: Date | null;
  plannedArrival: Date | null;
  actualDeparture: Date | null;
  actualArrival: Date | null;
  totalDistanceKm: number | null;
  notes: string | null;
  cancellationReason: string | null;
  cancelledAt: Date | null;
  currentLat?: number | null;
  currentLng?: number | null;
  currentHeading?: number | null;
  currentSpeed?: number | null;
  currentAccuracy?: number | null;
  lastLocationAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockTripLocation {
  id: string;
  tripId: string;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  timestamp: Date;
  createdAt: Date;
}

export interface MockTripShipment {
  id: string;
  tripId: string;
  shipmentId: string;
  bookingId: string | null;
  loadedWeightKg: number;
  createdAt: Date;
}

export interface MockTripStop {
  id: string;
  tripId: string;
  shipmentId: string | null;
  stopNumber: number;
  stopType: string;
  city: string;
  state: string | null;
  address: string;
  latitude: number;
  longitude: number;
  contactName: string | null;
  contactPhone: string | null;
  plannedTime: Date | null;
  actualTime: Date | null;
  status: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function matchesBookingCondition(b: MockBooking, cond: any): boolean {
  if (!cond) return true;
  if (cond.id !== undefined) {
    if (typeof cond.id === 'string' && b.id !== cond.id) return false;
    if (cond.id?.in && Array.isArray(cond.id.in) && !cond.id.in.includes(b.id)) return false;
  }
  if (cond.bookingNumber && b.bookingNumber !== cond.bookingNumber) return false;
  if (cond.shipmentId && b.shipmentId !== cond.shipmentId) return false;
  if (cond.truckId !== undefined) {
    if (typeof cond.truckId === 'string' && b.truckId !== cond.truckId) return false;
    if (cond.truckId?.in && Array.isArray(cond.truckId.in) && !cond.truckId.in.includes(b.truckId)) return false;
  }
  if (cond.shipperId && b.shipperId !== cond.shipperId) return false;
  if (cond.carrierCompanyId && b.carrierCompanyId !== cond.carrierCompanyId) return false;
  if (cond.status !== undefined) {
    if (typeof cond.status === 'string' && b.status !== cond.status) return false;
    if (cond.status?.in && Array.isArray(cond.status.in) && !cond.status.in.includes(b.status)) return false;
  }
  if (cond.tripId !== undefined && b.tripId !== cond.tripId) return false;
  return true;
}

function filterBookings(bookings: MockBooking[], where?: any): MockBooking[] {
  if (!where) return [...bookings];
  return bookings.filter((b) => {
    if (where.OR && Array.isArray(where.OR)) {
      return where.OR.some((subWhere: any) => matchesBookingCondition(b, subWhere));
    }
    return matchesBookingCondition(b, where);
  });
}

function matchesTripCondition(t: MockTrip, cond: any, tripShipments: MockTripShipment[] = []): boolean {
  if (!cond) return true;
  if (cond.id !== undefined) {
    if (typeof cond.id === 'string' && t.id !== cond.id) return false;
    if (cond.id?.in && Array.isArray(cond.id.in) && !cond.id.in.includes(t.id)) return false;
    if (cond.id?.not && t.id === cond.id.not) return false;
  }
  if (cond.tripNumber && t.tripNumber !== cond.tripNumber) return false;
  if (cond.truckId !== undefined) {
    if (typeof cond.truckId === 'string' && t.truckId !== cond.truckId) return false;
    if (cond.truckId?.in && Array.isArray(cond.truckId.in) && !cond.truckId.in.includes(t.truckId)) return false;
  }
  if (cond.driverId !== undefined) {
    if (typeof cond.driverId === 'string' && t.driverId !== cond.driverId) return false;
    if (cond.driverId?.in && Array.isArray(cond.driverId.in) && !cond.driverId.in.includes(t.driverId)) return false;
  }
  if (cond.creatorId !== undefined && t.creatorId !== cond.creatorId) return false;
  if (cond.companyId && t.companyId !== cond.companyId) return false;
  if (cond.status !== undefined) {
    if (typeof cond.status === 'string' && t.status !== cond.status) return false;
    if (cond.status?.in && Array.isArray(cond.status.in) && !cond.status.in.includes(t.status)) return false;
  }
  if (cond.tripShipments?.some?.shipmentId?.in) {
    const validShipmentIds: string[] = cond.tripShipments.some.shipmentId.in;
    const hasShipment = tripShipments.some((ts) => ts.tripId === t.id && validShipmentIds.includes(ts.shipmentId));
    if (!hasShipment) return false;
  }
  return true;
}

function filterTrips(trips: MockTrip[], where?: any, tripShipments: MockTripShipment[] = []): MockTrip[] {
  if (!where) return [...trips];
  return trips.filter((t) => {
    if (where.OR && Array.isArray(where.OR)) {
      return where.OR.some((subWhere: any) => matchesTripCondition(t, subWhere, tripShipments));
    }
    return matchesTripCondition(t, where, tripShipments);
  });
}

function filterStops(stops: MockTripStop[], where?: any): MockTripStop[] {
  if (!where) return [...stops];
  return stops.filter((s) => {
    if (where.id && s.id !== where.id) return false;
    if (where.tripId && s.tripId !== where.tripId) return false;
    if (where.status && s.status !== where.status) return false;
    return true;
  });
}

function matchesTruckCondition(truck: MockTruck, cond: any): boolean {
  if (!cond) return true;
  if (cond.id !== undefined) {
    if (typeof cond.id === 'string' && truck.id !== cond.id) return false;
    if (cond.id?.in && Array.isArray(cond.id.in) && !cond.id.in.includes(truck.id)) return false;
    if (cond.id?.not && truck.id === cond.id.not) return false;
  }
  if (cond.registrationNumber && truck.registrationNumber !== cond.registrationNumber) return false;
  if (cond.truckType && truck.truckType !== cond.truckType) return false;
  if (cond.status) {
    if (typeof cond.status === 'string' && truck.status !== cond.status) return false;
    if (cond.status?.in && !cond.status.in.includes(truck.status)) return false;
  }
  if (cond.currentCity) {
    const term = typeof cond.currentCity === 'string' ? cond.currentCity : cond.currentCity.contains;
    if (term && !truck.currentCity.toLowerCase().includes(term.toLowerCase())) return false;
  }
  if (cond.hasRefrigeration !== undefined && truck.hasRefrigeration !== cond.hasRefrigeration) return false;
  if (cond.hasGpsTracking !== undefined && truck.hasGpsTracking !== cond.hasGpsTracking) return false;
  if (cond.hazmatCertified !== undefined && truck.hazmatCertified !== cond.hazmatCertified) return false;
  if (cond.driverName) {
    const term = typeof cond.driverName === 'string' ? cond.driverName : cond.driverName.contains;
    if (term && (!truck.driverName || !truck.driverName.toLowerCase().includes(term.toLowerCase()))) return false;
  }
  if (cond.availableCapacityTonnes?.gte && truck.availableCapacityTonnes < cond.availableCapacityTonnes.gte) return false;
  if (cond.companyId !== undefined && truck.companyId !== cond.companyId) return false;
  if (cond.ownerId !== undefined && truck.ownerId !== cond.ownerId) return false;
  return true;
}

function filterTrucks(trucks: MockTruck[], where?: any): MockTruck[] {
  if (!where) return [...trucks];
  return trucks.filter((t) => {
    if (where.OR && Array.isArray(where.OR)) {
      return where.OR.some((subWhere: any) => matchesTruckCondition(t, subWhere));
    }
    return matchesTruckCondition(t, where);
  });
}

function matchesCondition(shipment: MockShipment, cond: any): boolean {
  if (!cond) return true;
  if (cond.id !== undefined) {
    if (typeof cond.id === 'string' && shipment.id !== cond.id) return false;
    if (cond.id?.in && Array.isArray(cond.id.in) && !cond.id.in.includes(shipment.id)) return false;
    if (cond.id?.not && shipment.id === cond.id.not) return false;
  }
  if (cond.shipmentNumber && shipment.shipmentNumber !== cond.shipmentNumber) return false;
  if (cond.shipperId && shipment.shipperId !== cond.shipperId) return false;
  if (cond.companyId !== undefined) {
    if (cond.companyId === null && shipment.companyId !== null) return false;
    if (typeof cond.companyId === 'string' && shipment.companyId !== cond.companyId) return false;
    if (cond.companyId?.in && !cond.companyId.in.includes(shipment.companyId)) return false;
  }
  if (cond.status) {
    if (typeof cond.status === 'string' && shipment.status !== cond.status) return false;
    if (cond.status?.in && !cond.status.in.includes(shipment.status)) return false;
    if (cond.status?.not && shipment.status === cond.status.not) return false;
  }
  if (cond.category && shipment.category !== cond.category) return false;
  if (cond.pickupCity) {
    const term = typeof cond.pickupCity === 'string' ? cond.pickupCity : cond.pickupCity.contains;
    if (term && !shipment.pickupCity.toLowerCase().includes(term.toLowerCase())) return false;
  }
  if (cond.deliveryCity) {
    const term = typeof cond.deliveryCity === 'string' ? cond.deliveryCity : cond.deliveryCity.contains;
    if (term && !shipment.deliveryCity.toLowerCase().includes(term.toLowerCase())) return false;
  }
  if (cond.shipmentNumber?.contains && !shipment.shipmentNumber.toLowerCase().includes(cond.shipmentNumber.contains.toLowerCase())) return false;
  if (cond.title?.contains && (!shipment.title || !shipment.title.toLowerCase().includes(cond.title.contains.toLowerCase()))) return false;
  if (cond.goodsDescription?.contains && !shipment.goodsDescription.toLowerCase().includes(cond.goodsDescription.contains.toLowerCase())) return false;
  return true;
}

function filterShipments(shipments: MockShipment[], where?: any): MockShipment[] {
  if (!where) return [...shipments];
  return shipments.filter((s) => {
    if (where.AND && Array.isArray(where.AND)) {
      const andMatch = where.AND.every((subWhere: any) => {
        if (subWhere.OR && Array.isArray(subWhere.OR)) {
          return subWhere.OR.some((orCond: any) => matchesCondition(s, orCond));
        }
        return matchesCondition(s, subWhere);
      });
      if (!andMatch) return false;
    }
    if (where.OR && Array.isArray(where.OR)) {
      const orMatch = where.OR.some((subWhere: any) => matchesCondition(s, subWhere));
      if (!orMatch) return false;
    }
    return matchesCondition(s, where);
  });
}

export function createMockPrisma() {
  const users: MockUser[] = [];
  const companies: MockCompany[] = [];
  const memberships: MockMembership[] = [];
  const invitations: MockInvitation[] = [];
  const verificationDocs: MockVerificationDocument[] = [];
  const auditLogs: MockVerificationAuditLog[] = [];
  const shipments: MockShipment[] = [];
  const trucks: MockTruck[] = [];
  const bookings: MockBooking[] = [];
  const trips: MockTrip[] = [];
  const tripShipments: MockTripShipment[] = [];
  const tripStops: MockTripStop[] = [];
  const tripLocations: MockTripLocation[] = [];

  function enrichTruck(trk: MockTruck, include?: any) {
    const result: any = { ...trk };
    if (include?.trips) {
      let trs = trips.filter((item) => item.truckId === trk.id);
      if (include.trips.where?.status?.in) {
        trs = trs.filter((item) => include.trips.where.status.in.includes(item.status));
      }
      result.trips = trs.map((item) => enrichTrip(item, include.trips.include));
    }
    return result;
  }

  function enrichBooking(b: MockBooking, include?: any) {
    const result: any = { ...b };
    if (include?.shipment) {
      const s = shipments.find((item) => item.id === b.shipmentId);
      result.shipment = s ? { ...s } : null;
    }
    if (include?.truck) {
      const t = trucks.find((item) => item.id === b.truckId);
      result.truck = t ? { ...t } : null;
    }
    if (include?.trip) {
      const tr = trips.find((item) => item.id === b.tripId);
      result.trip = tr ? { ...tr } : null;
    }
    return result;
  }

  function enrichTrip(t: MockTrip, include?: any) {
    const result: any = { ...t };
    if (include?.truck) {
      const trk = trucks.find((item) => item.id === t.truckId);
      result.truck = trk ? { ...trk } : null;
    }
    if (include?.driver) {
      const d = users.find((item) => item.id === t.driverId);
      result.driver = d ? { id: d.id, name: d.name, phone: d.phone, email: d.email } : null;
    }
    if (include?.stops) {
      const st = tripStops.filter((item) => item.tripId === t.id);
      st.sort((a, b) => a.stopNumber - b.stopNumber);
      result.stops = st.map((s) => ({ ...s }));
    }
    if (include?.tripShipments) {
      const ts = tripShipments.filter((item) => item.tripId === t.id);
      result.tripShipments = ts.map((item) => {
        const s = shipments.find((sh) => sh.id === item.shipmentId);
        return {
          ...item,
          shipment: s ? { ...s } : null,
        };
      });
    }
    if (include?.bookings) {
      const bk = bookings.filter((item) => item.tripId === t.id);
      result.bookings = bk.map((b) => ({ ...b }));
    }
    if (include?.locations) {
      const locs = tripLocations.filter((item) => item.tripId === t.id);
      locs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      result.locations = locs.map((l) => ({ ...l }));
    }
    return result;
  }

  const mock = {
    users,
    companies,
    memberships,
    invitations,
    verificationDocs,
    auditLogs,
    shipments,
    trucks,
    bookings,
    trips,
    tripShipments,
    tripStops,
    tripLocations,
    user: {
      findFirst: vi.fn(async ({ where }: { where: { OR?: Array<{ email?: string; phone?: string }> } }) => {
        if (where?.OR) {
          return users.find((u) =>
            where.OR!.some(
              (cond) =>
                (cond.email && u.email === cond.email) ||
                (cond.phone && u.phone === cond.phone)
            )
          ) || null;
        }
        return null;
      }),
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; email?: string }; include?: any }) => {
        const u = users.find((x) => (where.id && x.id === where.id) || (where.email && x.email === where.email));
        if (!u) return null;
        const res: any = { ...u };
        if (include?.memberships) {
          res.memberships = memberships
            .filter((m) => m.userId === u.id)
            .map((m) => {
              const comp = companies.find((c) => c.id === m.companyId);
              return { ...m, company: comp };
            });
        }
        if (include?.verificationDocs) {
          res.verificationDocs = verificationDocs.filter(
            (d) =>
              d.userId === u.id &&
              (!include.verificationDocs.where?.category || d.category === include.verificationDocs.where.category)
          );
        }
        return res;
      }),
      findMany: vi.fn(async ({ where, include, select }: { where?: any; include?: any; select?: any }) => {
        let list = [...users];
        if (where?.verificationStatus?.in) {
          list = list.filter((u) => where.verificationStatus.in.includes(u.verificationStatus));
        }
        return list.map((u) => {
          const docs = verificationDocs.filter((d) => d.userId === u.id && d.category === 'INDIVIDUAL');
          if (select) {
            return {
              id: u.id,
              name: u.name,
              email: u.email,
              phone: u.phone,
              role: u.role,
              verificationStatus: u.verificationStatus,
              createdAt: u.createdAt,
              verificationDocs: docs,
            };
          }
          return { ...u, verificationDocs: docs };
        });
      }),
      create: vi.fn(async ({ data, select }: { data: any; select?: any }) => {
        const newUser: MockUser = {
          id: randomUUID(),
          name: data.name,
          email: data.email,
          phone: data.phone,
          passwordHash: data.passwordHash,
          role: data.role || 'SHIPPER',
          accountType: data.accountType || 'INDIVIDUAL',
          verificationStatus: data.verificationStatus || 'NOT_SUBMITTED',
          cityHub: data.cityHub || null,
          avatarUrl: data.avatarUrl || null,
          rating: 5.0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        users.push(newUser);
        if (select) {
          const result: any = {};
          for (const key of Object.keys(select)) {
            if (select[key]) {
              result[key] = (newUser as any)[key];
            }
          }
          return result;
        }
        return newUser;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return users[idx];
      }),
    },
    company: {
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; gstin?: string }; include?: any }) => {
        const c = companies.find((x) => (where.id && x.id === where.id) || (where.gstin && x.gstin === where.gstin));
        if (!c) return null;
        const res: any = { ...c };
        if (include) {
          const admin = users.find((u) => u.id === c.adminId);
          const compMemberships = memberships.filter((m) => m.companyId === c.id);
          const compInvites = invitations.filter((i) => i.companyId === c.id);
          const docs = verificationDocs.filter((d) => d.companyId === c.id);
          res.admin = admin;
          if (include.memberships) {
            res.memberships = include.memberships.where?.userId
              ? compMemberships.filter((m) => m.userId === include.memberships.where.userId)
              : compMemberships;
          }
          if (include.verificationDocs) {
            res.verificationDocs = docs;
          }
          res._count = {
            memberships: compMemberships.length,
            invitations: compInvites.length,
          };
        }
        return res;
      }),
      findMany: vi.fn(async ({ where, select }: { where?: any; select?: any }) => {
        let list = [...companies];
        if (where?.verificationStatus?.in) {
          list = list.filter((c) => where.verificationStatus.in.includes(c.verificationStatus));
        }
        return list.map((c) => {
          const admin = users.find((u) => u.id === c.adminId);
          const docs = verificationDocs.filter((d) => d.companyId === c.id && d.category === 'COMPANY');
          if (select) {
            return {
              id: c.id,
              legalName: c.legalName,
              gstin: c.gstin,
              businessType: c.businessType,
              verificationStatus: c.verificationStatus,
              createdAt: c.createdAt,
              admin: admin ? { id: admin.id, name: admin.name, email: admin.email } : null,
              verificationDocs: docs,
            };
          }
          return { ...c, admin, verificationDocs: docs };
        });
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newComp: MockCompany = {
          id: randomUUID(),
          legalName: data.legalName,
          businessType: data.businessType,
          gstin: data.gstin,
          registeredAddress: data.registeredAddress,
          fleetSize: data.fleetSize || null,
          adminId: data.adminId,
          verificationStatus: data.verificationStatus || 'NOT_SUBMITTED',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        companies.push(newComp);
        return newComp;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = companies.findIndex((c) => c.id === where.id);
        if (idx === -1) throw new Error('Company not found');
        companies[idx] = { ...companies[idx], ...data, updatedAt: new Date() };
        return companies[idx];
      }),
    },
    companyMembership: {
      findFirst: vi.fn(async ({ where }: { where: { userId?: string; companyId?: string; status?: string } }) => {
        const m = memberships.find(
          (x) =>
            (!where.userId || x.userId === where.userId) &&
            (!where.companyId || x.companyId === where.companyId) &&
            (!where.status || x.status === where.status)
        );
        return m ? { ...m } : null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { userId_companyId?: { userId: string; companyId: string } } }) => {
        if (where.userId_companyId) {
          const m = memberships.find(
            (x) => x.userId === where.userId_companyId!.userId && x.companyId === where.userId_companyId!.companyId
          );
          return m ? { ...m } : null;
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, include }: { where: { companyId?: string; userId?: string; role?: string; status?: string }; include?: any }) => {
        return memberships
          .filter(
            (m) =>
              (!where.companyId || m.companyId === where.companyId) &&
              (!where.userId || m.userId === where.userId) &&
              (!where.role || m.role === where.role) &&
              (!where.status || m.status === where.status)
          )
          .map((m) => {
            if (include?.user) {
              const u = users.find((x) => x.id === m.userId);
              return { ...m, user: u };
            }
            return { ...m };
          });
      }),
      create: vi.fn(async ({ data, include }: { data: any; include?: any }) => {
        const newMem: MockMembership = {
          id: randomUUID(),
          userId: data.userId,
          companyId: data.companyId,
          role: data.role || 'MEMBER',
          status: data.status || 'ACTIVE',
          joinedAt: new Date(),
          updatedAt: new Date(),
        };
        memberships.push(newMem);
        if (include?.company) {
          const comp = companies.find((c) => c.id === newMem.companyId);
          return { ...newMem, company: comp };
        }
        return newMem;
      }),
    },
    invitation: {
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; code?: string }; include?: any }) => {
        const inv = invitations.find((i) => (where.id && i.id === where.id) || (where.code && i.code === where.code));
        if (!inv) return null;
        if (include?.company) {
          const comp = companies.find((c) => c.id === inv.companyId);
          return { ...inv, company: comp };
        }
        return { ...inv };
      }),
      create: vi.fn(async ({ data, include }: { data: any; include?: any }) => {
        const newInv: MockInvitation = {
          id: randomUUID(),
          code: data.code,
          companyId: data.companyId,
          role: data.role,
          createdById: data.createdById,
          invitedEmail: data.invitedEmail || null,
          expiresAt: data.expiresAt,
          used: data.used || false,
          usedById: null,
          usedAt: null,
          createdAt: new Date(),
        };
        invitations.push(newInv);
        if (include?.company) {
          const comp = companies.find((c) => c.id === newInv.companyId);
          return { ...newInv, company: comp };
        }
        return newInv;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = invitations.findIndex((i) => i.id === where.id);
        if (idx === -1) throw new Error('Invitation not found');
        invitations[idx] = { ...invitations[idx], ...data };
        return invitations[idx];
      }),
    },
    verificationDocument: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; s3Key?: string } }) => {
        const doc = verificationDocs.find(
          (d) => (where.id && d.id === where.id) || (where.s3Key && d.s3Key === where.s3Key)
        );
        return doc ? { ...doc } : null;
      }),
      findFirst: vi.fn(async ({ where, orderBy }: { where: any; orderBy?: any }) => {
        let matches = verificationDocs.filter((d) => {
          if (where.userId && d.userId !== where.userId) return false;
          if (where.companyId && d.companyId !== where.companyId) return false;
          if (where.type && d.type !== where.type) return false;
          if (where.category && d.category !== where.category) return false;
          return true;
        });
        if (orderBy?.version === 'desc') {
          matches = matches.sort((a, b) => b.version - a.version);
        }
        return matches[0] ? { ...matches[0] } : null;
      }),
      findMany: vi.fn(async ({ where, orderBy }: { where?: any; orderBy?: any }) => {
        let matches = verificationDocs.filter((d) => {
          if (where?.userId && d.userId !== where.userId) return false;
          if (where?.companyId && d.companyId !== where.companyId) return false;
          if (where?.category && d.category !== where.category) return false;
          if (where?.status && d.status !== where.status) return false;
          return true;
        });
        return matches.map((m) => ({ ...m }));
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newDoc: MockVerificationDocument = {
          id: randomUUID(),
          category: data.category,
          type: data.type,
          s3Key: data.s3Key,
          s3Bucket: data.s3Bucket,
          fileName: data.fileName,
          fileSize: data.fileSize,
          mimeType: data.mimeType,
          status: data.status || 'SUBMITTED',
          version: data.version || 1,
          reviewRemarks: data.reviewRemarks || null,
          reviewedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          userId: data.userId || null,
          companyId: data.companyId || null,
          uploadedById: data.uploadedById,
          reviewedById: null,
        };
        verificationDocs.push(newDoc);
        return { ...newDoc };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = verificationDocs.findIndex((d) => d.id === where.id);
        if (idx === -1) throw new Error('Document not found');
        verificationDocs[idx] = { ...verificationDocs[idx], ...data, updatedAt: new Date() };
        return { ...verificationDocs[idx] };
      }),
    },
    verificationAuditLog: {
      findMany: vi.fn(async ({ where, orderBy }: { where?: any; orderBy?: any }) => {
        return auditLogs
          .filter((l) => (!where?.entityId || l.entityId === where.entityId) && (!where?.entityType || l.entityType === where.entityType))
          .map((l) => ({ ...l }));
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newLog: MockVerificationAuditLog = {
          id: randomUUID(),
          entityType: data.entityType,
          entityId: data.entityId,
          previousStatus: data.previousStatus,
          newStatus: data.newStatus,
          remarks: data.remarks || null,
          performedById: data.performedById,
          createdAt: new Date(),
        };
        auditLogs.push(newLog);
        return { ...newLog };
      }),
    },
    shipment: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; shipmentNumber?: string } }) => {
        const s = shipments.find(
          (item) => (where.id && item.id === where.id) || (where.shipmentNumber && item.shipmentNumber === where.shipmentNumber)
        );
        return s ? { ...s } : null;
      }),
      findFirst: vi.fn(async ({ where }: { where: any }) => {
        const matches = filterShipments(shipments, where);
        return matches[0] ? { ...matches[0] } : null;
      }),
      findMany: vi.fn(async ({ where, skip = 0, take = 50, orderBy }: { where?: any; skip?: number; take?: number; orderBy?: any }) => {
        let matches = filterShipments(shipments, where);
        if (orderBy) {
          const field = Object.keys(orderBy)[0];
          const direction = orderBy[field];
          matches.sort((a: any, b: any) => {
            const valA = a[field] instanceof Date ? a[field].getTime() : a[field];
            const valB = b[field] instanceof Date ? b[field].getTime() : b[field];
            if (valA < valB) return direction === 'asc' ? -1 : 1;
            if (valA > valB) return direction === 'asc' ? 1 : -1;
            return 0;
          });
        }
        return matches.slice(skip, skip + take).map((s) => ({ ...s }));
      }),
      count: vi.fn(async ({ where }: { where?: any }) => {
        const matches = filterShipments(shipments, where);
        return matches.length;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newShipment: MockShipment = {
          id: randomUUID(),
          shipmentNumber: data.shipmentNumber,
          title: data.title || null,
          goodsDescription: data.goodsDescription,
          category: data.category || 'GENERAL_CARGO',
          status: data.status || 'DRAFT',
          pickupAddress: data.pickupAddress,
          pickupCity: data.pickupCity,
          pickupState: data.pickupState || null,
          pickupPincode: data.pickupPincode || null,
          pickupLat: data.pickupLat,
          pickupLng: data.pickupLng,
          pickupContactName: data.pickupContactName,
          pickupContactPhone: data.pickupContactPhone,
          pickupWindowStart: data.pickupWindowStart instanceof Date ? data.pickupWindowStart : new Date(data.pickupWindowStart),
          pickupWindowEnd: data.pickupWindowEnd instanceof Date ? data.pickupWindowEnd : new Date(data.pickupWindowEnd),
          deliveryAddress: data.deliveryAddress,
          deliveryCity: data.deliveryCity,
          deliveryState: data.deliveryState || null,
          deliveryPincode: data.deliveryPincode || null,
          deliveryLat: data.deliveryLat,
          deliveryLng: data.deliveryLng,
          deliveryContactName: data.deliveryContactName,
          deliveryContactPhone: data.deliveryContactPhone,
          deliveryWindowStart: data.deliveryWindowStart ? (data.deliveryWindowStart instanceof Date ? data.deliveryWindowStart : new Date(data.deliveryWindowStart)) : null,
          deliveryWindowEnd: data.deliveryWindowEnd instanceof Date ? data.deliveryWindowEnd : new Date(data.deliveryWindowEnd),
          weightKg: data.weightKg,
          quantity: data.quantity || null,
          volumeCbm: data.volumeCbm || null,
          lengthCm: data.lengthCm || null,
          widthCm: data.widthCm || null,
          heightCm: data.heightCm || null,
          requiredTruckType: data.requiredTruckType || 'ANY',
          requiredCapacityTonnes: data.requiredCapacityTonnes || null,
          specialInstructions: data.specialInstructions || null,
          fragile: data.fragile ?? false,
          requiresTemperatureControl: data.requiresTemperatureControl ?? false,
          temperatureMin: data.temperatureMin || null,
          temperatureMax: data.temperatureMax || null,
          estimatedPrice: data.estimatedPrice || null,
          currency: data.currency || 'INR',
          cancelledAt: null,
          cancellationReason: null,
          shipperId: data.shipperId,
          companyId: data.companyId || null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        shipments.push(newShipment);
        return { ...newShipment };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = shipments.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error('Shipment not found');
        shipments[idx] = {
          ...shipments[idx],
          ...data,
          updatedAt: new Date(),
        };
        return { ...shipments[idx] };
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = shipments.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error('Shipment not found');
        const removed = shipments.splice(idx, 1)[0];
        return { ...removed };
      }),
    },
    truck: {
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; registrationNumber?: string }; include?: any }) => {
        const t = trucks.find(
          (x) => (where.id && x.id === where.id) || (where.registrationNumber && x.registrationNumber === where.registrationNumber)
        );
        return t ? enrichTruck(t, include) : null;
      }),
      findFirst: vi.fn(async ({ where, include }: { where: any; include?: any }) => {
        const matches = filterTrucks(trucks, where);
        return matches[0] ? enrichTruck(matches[0], include) : null;
      }),
      findMany: vi.fn(async ({ where, skip = 0, take = 50, orderBy, include }: { where?: any; skip?: number; take?: number; orderBy?: any; include?: any }) => {
        let matches = filterTrucks(trucks, where);
        if (orderBy) {
          const field = Object.keys(orderBy)[0];
          const direction = orderBy[field];
          matches.sort((a: any, b: any) => {
            const valA = a[field] instanceof Date ? a[field].getTime() : a[field];
            const valB = b[field] instanceof Date ? b[field].getTime() : b[field];
            if (valA < valB) return direction === 'asc' ? -1 : 1;
            if (valA > valB) return direction === 'asc' ? 1 : -1;
            return 0;
          });
        }
        return matches.slice(skip, skip + take).map((t) => enrichTruck(t, include));
      }),
      count: vi.fn(async ({ where }: { where?: any }) => {
        const matches = filterTrucks(trucks, where);
        return matches.length;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newTruck: MockTruck = {
          id: randomUUID(),
          registrationNumber: data.registrationNumber,
          truckType: data.truckType || 'OPEN_BODY',
          capacityTonnes: data.capacityTonnes,
          availableCapacityTonnes: data.availableCapacityTonnes ?? data.capacityTonnes,
          volumeCapacityCbm: data.volumeCapacityCbm || null,
          lengthMeters: data.lengthMeters || null,
          widthMeters: data.widthMeters || null,
          heightMeters: data.heightMeters || null,
          status: data.status || 'AVAILABLE',
          currentCity: data.currentCity,
          currentState: data.currentState || null,
          currentLat: data.currentLat,
          currentLng: data.currentLng,
          destinationCity: data.destinationCity || null,
          destinationLat: data.destinationLat || null,
          destinationLng: data.destinationLng || null,
          availableFrom: data.availableFrom instanceof Date ? data.availableFrom : new Date(data.availableFrom || Date.now()),
          availableUntil: data.availableUntil ? (data.availableUntil instanceof Date ? data.availableUntil : new Date(data.availableUntil)) : null,
          hasRefrigeration: data.hasRefrigeration ?? false,
          hasLiftgate: data.hasLiftgate ?? false,
          hasGpsTracking: data.hasGpsTracking ?? false,
          hazmatCertified: data.hazmatCertified ?? false,
          temperatureMin: data.temperatureMin || null,
          temperatureMax: data.temperatureMax || null,
          driverName: data.driverName || null,
          driverPhone: data.driverPhone || null,
          ownerId: data.ownerId || null,
          companyId: data.companyId || null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        trucks.push(newTruck);
        return { ...newTruck };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = trucks.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error('Truck not found');
        trucks[idx] = { ...trucks[idx], ...data, updatedAt: new Date() };
        return { ...trucks[idx] };
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = trucks.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error('Truck not found');
        const removed = trucks.splice(idx, 1)[0];
        return { ...removed };
      }),
    },
    enrichBooking: (b: MockBooking, include?: any) => enrichBooking(b, include),
    enrichTrip: (t: MockTrip, include?: any) => enrichTrip(t, include),
    booking: {
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; bookingNumber?: string }; include?: any }) => {
        const b = bookings.find(
          (item) => (where.id && item.id === where.id) || (where.bookingNumber && item.bookingNumber === where.bookingNumber)
        );
        if (!b) return null;
        return enrichBooking(b, include);
      }),
      findFirst: vi.fn(async ({ where, include }: { where: any; include?: any }) => {
        const matches = filterBookings(bookings, where);
        return matches[0] ? enrichBooking(matches[0], include) : null;
      }),
      findMany: vi.fn(
        async ({
          where,
          skip = 0,
          take = 50,
          orderBy,
          include,
        }: {
          where?: any;
          skip?: number;
          take?: number;
          orderBy?: any;
          include?: any;
        }) => {
          let matches = filterBookings(bookings, where);
          if (orderBy) {
            const field = Object.keys(orderBy)[0];
            const direction = orderBy[field];
            matches.sort((a: any, b: any) => {
              const valA = a[field] instanceof Date ? a[field].getTime() : a[field];
              const valB = b[field] instanceof Date ? b[field].getTime() : b[field];
              if (valA < valB) return direction === 'asc' ? -1 : 1;
              if (valA > valB) return direction === 'asc' ? 1 : -1;
              return 0;
            });
          }
          return matches.slice(skip, skip + take).map((b) => enrichBooking(b, include));
        }
      ),
      count: vi.fn(async ({ where }: { where?: any }) => {
        const matches = filterBookings(bookings, where);
        return matches.length;
      }),
      create: vi.fn(async ({ data, include }: { data: any; include?: any }) => {
        const newBooking: MockBooking = {
          id: randomUUID(),
          bookingNumber: data.bookingNumber,
          shipmentId: data.shipmentId,
          truckId: data.truckId,
          shipperId: data.shipperId,
          carrierCompanyId: data.carrierCompanyId || null,
          carrierUserId: data.carrierUserId || null,
          status: data.status || 'PENDING',
          agreedPrice: data.agreedPrice ?? null,
          currency: data.currency || 'INR',
          notes: data.notes || null,
          rejectionReason: data.rejectionReason || null,
          cancellationReason: data.cancellationReason || null,
          cancelledById: data.cancelledById || null,
          tripId: data.tripId || null,
          acceptedAt: data.acceptedAt ? new Date(data.acceptedAt) : null,
          confirmedAt: data.confirmedAt ? new Date(data.confirmedAt) : null,
          rejectedAt: data.rejectedAt ? new Date(data.rejectedAt) : null,
          cancelledAt: data.cancelledAt ? new Date(data.cancelledAt) : null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        bookings.push(newBooking);
        return enrichBooking(newBooking, include);
      }),
      update: vi.fn(async ({ where, data, include }: { where: { id: string }; data: any; include?: any }) => {
        const idx = bookings.findIndex((b) => b.id === where.id);
        if (idx === -1) throw new Error('Booking not found');
        bookings[idx] = { ...bookings[idx], ...data, updatedAt: new Date() };
        return enrichBooking(bookings[idx], include);
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = bookings.findIndex((b) => b.id === where.id);
        if (idx === -1) throw new Error('Booking not found');
        const removed = bookings.splice(idx, 1)[0];
        return { ...removed };
      }),
    },
    trip: {
      findUnique: vi.fn(async ({ where, include }: { where: { id?: string; tripNumber?: string }; include?: any }) => {
        const t = trips.find(
          (item) => (where.id && item.id === where.id) || (where.tripNumber && item.tripNumber === where.tripNumber)
        );
        if (!t) return null;
        return enrichTrip(t, include);
      }),
      findFirst: vi.fn(async ({ where, include }: { where: any; include?: any }) => {
        const matches = filterTrips(trips, where, tripShipments);
        return matches[0] ? enrichTrip(matches[0], include) : null;
      }),
      findMany: vi.fn(
        async ({
          where,
          skip = 0,
          take = 50,
          orderBy,
          include,
        }: {
          where?: any;
          skip?: number;
          take?: number;
          orderBy?: any;
          include?: any;
        }) => {
          let matches = filterTrips(trips, where, tripShipments);
          if (orderBy) {
            const field = Object.keys(orderBy)[0];
            const direction = orderBy[field];
            matches.sort((a: any, b: any) => {
              const valA = a[field] instanceof Date ? a[field].getTime() : a[field];
              const valB = b[field] instanceof Date ? b[field].getTime() : b[field];
              if (valA < valB) return direction === 'asc' ? -1 : 1;
              if (valA > valB) return direction === 'asc' ? 1 : -1;
              return 0;
            });
          }
          return matches.slice(skip, skip + take).map((t) => enrichTrip(t, include));
        }
      ),
      count: vi.fn(async ({ where }: { where?: any }) => {
        const matches = filterTrips(trips, where, tripShipments);
        return matches.length;
      }),
      create: vi.fn(async ({ data, include }: { data: any; include?: any }) => {
        const newTrip: MockTrip = {
          id: randomUUID(),
          tripNumber: data.tripNumber,
          truckId: data.truckId,
          driverId: data.driverId || null,
          companyId: data.companyId || null,
          creatorId: data.creatorId,
          status: data.status || 'PLANNED',
          plannedDeparture: data.plannedDeparture ? new Date(data.plannedDeparture) : null,
          plannedArrival: data.plannedArrival ? new Date(data.plannedArrival) : null,
          actualDeparture: null,
          actualArrival: null,
          totalDistanceKm: data.totalDistanceKm || null,
          notes: data.notes || null,
          cancellationReason: null,
          cancelledAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        trips.push(newTrip);

        if (data.stops?.create && Array.isArray(data.stops.create)) {
          data.stops.create.forEach((s: any, idx: number) => {
            tripStops.push({
              id: randomUUID(),
              tripId: newTrip.id,
              shipmentId: s.shipmentId || null,
              stopNumber: s.stopNumber || idx + 1,
              stopType: s.stopType,
              city: s.city,
              state: s.state || null,
              address: s.address,
              latitude: s.latitude,
              longitude: s.longitude,
              contactName: s.contactName || null,
              contactPhone: s.contactPhone || null,
              plannedTime: s.plannedTime ? new Date(s.plannedTime) : null,
              actualTime: null,
              status: s.status || 'PENDING',
              notes: s.notes || null,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
          });
        }

        if (data.tripShipments?.create && Array.isArray(data.tripShipments.create)) {
          data.tripShipments.create.forEach((ts: any) => {
            tripShipments.push({
              id: randomUUID(),
              tripId: newTrip.id,
              shipmentId: ts.shipmentId,
              bookingId: ts.bookingId || null,
              loadedWeightKg: ts.loadedWeightKg,
              createdAt: new Date(),
            });
          });
        }

        return enrichTrip(newTrip, include);
      }),
      update: vi.fn(async ({ where, data, include }: { where: { id: string }; data: any; include?: any }) => {
        const idx = trips.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error('Trip not found');
        trips[idx] = { ...trips[idx], ...data, updatedAt: new Date() };
        return enrichTrip(trips[idx], include);
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = trips.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error('Trip not found');
        const removed = trips.splice(idx, 1)[0];
        return { ...removed };
      }),
    },
    tripStop: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const s = tripStops.find((item) => item.id === where.id);
        return s ? { ...s } : null;
      }),
      findMany: vi.fn(async ({ where, orderBy }: { where?: any; orderBy?: any }) => {
        let matches = filterStops(tripStops, where);
        if (orderBy?.stopNumber) {
          matches.sort((a, b) => (orderBy.stopNumber === 'asc' ? a.stopNumber - b.stopNumber : b.stopNumber - a.stopNumber));
        }
        return matches.map((s) => ({ ...s }));
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newStop: MockTripStop = {
          id: randomUUID(),
          tripId: data.tripId,
          shipmentId: data.shipmentId || null,
          stopNumber: data.stopNumber,
          stopType: data.stopType,
          city: data.city,
          state: data.state || null,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          contactName: data.contactName || null,
          contactPhone: data.contactPhone || null,
          plannedTime: data.plannedTime ? new Date(data.plannedTime) : null,
          actualTime: null,
          status: data.status || 'PENDING',
          notes: data.notes || null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        tripStops.push(newStop);
        return { ...newStop };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = tripStops.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error('Trip stop not found');
        tripStops[idx] = { ...tripStops[idx], ...data, updatedAt: new Date() };
        return { ...tripStops[idx] };
      }),
      updateMany: vi.fn(async ({ where, data }: { where: any; data: any }) => {
        let count = 0;
        tripStops.forEach((s, idx) => {
          let match = true;
          if (where.tripId && s.tripId !== where.tripId) match = false;
          if (where.status?.in && !where.status.in.includes(s.status)) match = false;
          if (match) {
            tripStops[idx] = { ...s, ...data, updatedAt: new Date() };
            count++;
          }
        });
        return { count };
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = tripStops.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error('Trip stop not found');
        const removed = tripStops.splice(idx, 1)[0];
        return { ...removed };
      }),
    },
    tripShipment: {
      findMany: vi.fn(async ({ where }: { where?: any }) => {
        let matches = [...tripShipments];
        if (where?.tripId) matches = matches.filter((ts) => ts.tripId === where.tripId);
        if (where?.shipmentId) matches = matches.filter((ts) => ts.shipmentId === where.shipmentId);
        return matches.map((ts) => ({ ...ts }));
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const newTS: MockTripShipment = {
          id: randomUUID(),
          tripId: data.tripId,
          shipmentId: data.shipmentId,
          bookingId: data.bookingId || null,
          loadedWeightKg: data.loadedWeightKg,
          createdAt: new Date(),
        };
        tripShipments.push(newTS);
        return { ...newTS };
      }),
    },
    tripLocation: {
      create: vi.fn(async ({ data }: { data: any }) => {
        const newLoc: MockTripLocation = {
          id: randomUUID(),
          tripId: data.tripId,
          latitude: data.latitude,
          longitude: data.longitude,
          heading: data.heading ?? null,
          speed: data.speed ?? null,
          accuracy: data.accuracy ?? null,
          timestamp: data.timestamp instanceof Date ? data.timestamp : new Date(data.timestamp || Date.now()),
          createdAt: new Date(),
        };
        tripLocations.push(newLoc);
        return { ...newLoc };
      }),
      findMany: vi.fn(async ({ where, orderBy, take = 50, skip = 0 }: any) => {
        let matches = tripLocations.filter((l) => {
          if (where?.tripId && l.tripId !== where.tripId) return false;
          return true;
        });
        if (orderBy?.timestamp === 'desc') {
          matches.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        } else if (orderBy?.timestamp === 'asc') {
          matches.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        }
        return matches.slice(skip, skip + take).map((l) => ({ ...l }));
      }),
      findFirst: vi.fn(async ({ where, orderBy }: any) => {
        let matches = tripLocations.filter((l) => {
          if (where?.tripId && l.tripId !== where.tripId) return false;
          return true;
        });
        if (orderBy?.timestamp === 'desc') {
          matches.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        }
        return matches[0] ? { ...matches[0] } : null;
      }),
      deleteMany: vi.fn(async ({ where }: any) => {
        if (!where) {
          const count = tripLocations.length;
          tripLocations.length = 0;
          return { count };
        }
        let count = 0;
        for (let i = tripLocations.length - 1; i >= 0; i--) {
          const loc = tripLocations[i];
          if (where.tripId && loc.tripId !== where.tripId) continue;
          if (where.id?.in && Array.isArray(where.id.in) && !where.id.in.includes(loc.id)) continue;
          if (where.id?.notIn && Array.isArray(where.id.notIn) && where.id.notIn.includes(loc.id)) continue;
          tripLocations.splice(i, 1);
          count++;
        }
        return { count };
      }),
    },
    $transaction: vi.fn(async (cb: (tx: any) => Promise<any>) => {
      return cb(mock);
    }),
    $disconnect: vi.fn(async () => {}),
  };

  return mock;
}

export const mockPrisma = createMockPrisma();
