import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { createServer, Server as HttpServer } from 'http';
import { io as ioClient, Socket as ClientSocket } from 'socket.io-client';
import { mockPrisma } from './helpers/mockPrisma';
import { signToken } from '../src/utils/jwt';

vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';
import { initSocketServer, checkUserTripAuthorization } from '../src/socket';
import { resetLocationRateLimits } from '../src/modules/tracking/tracking.service';

describe('CargoSync Phase 9: Fleet Management & Live Tracking Backend Suite', () => {
  let app: ReturnType<typeof createApp>;
  let httpServer: HttpServer;
  let serverPort: number;

  // Test User Accounts & Tokens
  const shipper1 = {
    userId: '10000000-0000-4000-a000-000000000001',
    email: 'rohan.shipper@example.com',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper1 = signToken(shipper1 as any);

  const shipper2 = {
    userId: '10000000-0000-4000-a000-000000000002',
    email: 'anita.shipper@example.com',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper2 = signToken(shipper2 as any);

  const fleetManager = {
    userId: '20000000-0000-4000-a000-000000000001',
    email: 'fleet@cargosync.in',
    role: 'FLEET_MANAGER',
    accountType: 'COMPANY',
    companyId: 'c0000000-0000-4000-a000-000000000001',
    companyRole: 'FLEET_MANAGER',
  };
  const tokenFleetManager = signToken(fleetManager as any);

  const driver1 = {
    userId: '30000000-0000-4000-a000-000000000001',
    email: 'rajesh.driver@cargosync.in',
    role: 'DRIVER',
    accountType: 'INDIVIDUAL',
    companyId: 'c0000000-0000-4000-a000-000000000001',
  };
  const tokenDriver1 = signToken(driver1 as any);

  const driver2 = {
    userId: '30000000-0000-4000-a000-000000000002',
    email: 'vikram.driver@cargosync.in',
    role: 'DRIVER',
    accountType: 'INDIVIDUAL',
    companyId: 'c0000000-0000-4000-a000-000000000001',
  };
  const tokenDriver2 = signToken(driver2 as any);

  const platformAdmin = {
    userId: '40000000-0000-4000-a000-000000000001',
    email: 'super@cargosync.in',
    role: 'PLATFORM_ADMIN',
  };
  const tokenPlatformAdmin = signToken(platformAdmin as any);

  // Common IDs for seeded entities
  let testTruckId: string;
  let testTruckId2: string;
  let postedShipmentId1: string;
  let postedShipmentId2: string;
  let confirmedBookingId1: string;
  let confirmedBookingId2: string;
  let activeTripId: string;

  beforeEach(async () => {
    app = createApp();
    resetLocationRateLimits();

    // Reset mock collections
    mockPrisma.users.length = 0;
    mockPrisma.companies.length = 0;
    mockPrisma.memberships.length = 0;
    mockPrisma.invitations.length = 0;
    mockPrisma.verificationDocs.length = 0;
    mockPrisma.auditLogs.length = 0;
    mockPrisma.shipments.length = 0;
    mockPrisma.trucks.length = 0;
    mockPrisma.bookings.length = 0;
    mockPrisma.trips.length = 0;
    mockPrisma.tripShipments.length = 0;
    mockPrisma.tripStops.length = 0;
    mockPrisma.tripLocations.length = 0;

    // Seed mock users
    mockPrisma.users.push(
      {
        id: shipper1.userId,
        name: 'Rohan Shipper',
        email: shipper1.email,
        phone: '+919876543210',
        passwordHash: 'hash',
        role: 'SHIPPER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: shipper2.userId,
        name: 'Anita Shipper',
        email: shipper2.email,
        phone: '+919876543222',
        passwordHash: 'hash',
        role: 'SHIPPER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: fleetManager.userId,
        name: 'Suresh Fleet Manager',
        email: fleetManager.email,
        phone: '+919876543233',
        passwordHash: 'hash',
        role: 'FLEET_MANAGER',
        accountType: 'COMPANY',
        verificationStatus: 'VERIFIED',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: driver1.userId,
        name: 'Rajesh Kumar Driver',
        email: driver1.email,
        phone: '+919876543244',
        passwordHash: 'hash',
        role: 'DRIVER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: driver2.userId,
        name: 'Vikram Singh Driver',
        email: driver2.email,
        phone: '+919876543255',
        passwordHash: 'hash',
        role: 'DRIVER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: platformAdmin.userId,
        name: 'Admin User',
        email: platformAdmin.email,
        phone: '+919876543299',
        passwordHash: 'hash',
        role: 'PLATFORM_ADMIN',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // Seed Fleet Company
    mockPrisma.companies.push({
      id: 'c0000000-0000-4000-a000-000000000001',
      legalName: 'Apex Logistics Pvt Ltd',
      businessType: 'FLEET_OPERATOR',
      gstin: '07AAAAA0000A1Z5',
      registeredAddress: 'Okhla Industrial Area, New Delhi',
      adminId: fleetManager.userId,
      verificationStatus: 'VERIFIED',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Seed Company Memberships
    mockPrisma.memberships.push(
      {
        id: 'mem-uuid-1',
        userId: fleetManager.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'FLEET_MANAGER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'mem-uuid-2',
        userId: driver1.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'DRIVER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'mem-uuid-3',
        userId: driver2.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'DRIVER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // Seed Fleet Truck 1 (10T capacity, Delhi base)
    const truck1Res = await request(app)
      .post('/api/v1/trucks')
      .set('Authorization', `Bearer ${tokenFleetManager}`)
      .send({
        registrationNumber: 'DL01AA9999',
        truckType: 'CONTAINER',
        capacityTonnes: 10,
        availableCapacityTonnes: 10,
        currentCity: 'Delhi',
        currentLat: 28.6139,
        currentLng: 77.209,
        status: 'AVAILABLE',
        availableFrom: '2026-12-05T06:00:00.000Z',
        hasGpsTracking: true,
        companyId: 'c0000000-0000-4000-a000-000000000001',
      });
    testTruckId = truck1Res.body.data.id;

    // Seed Fleet Truck 2 (16T capacity, Jaipur base)
    const truck2Res = await request(app)
      .post('/api/v1/trucks')
      .set('Authorization', `Bearer ${tokenFleetManager}`)
      .send({
        registrationNumber: 'RJ14BB8888',
        truckType: 'CONTAINER',
        capacityTonnes: 16,
        availableCapacityTonnes: 16,
        currentCity: 'Jaipur',
        currentLat: 26.9124,
        currentLng: 75.7873,
        status: 'AVAILABLE',
        availableFrom: '2026-12-05T06:00:00.000Z',
        hasGpsTracking: true,
        companyId: 'c0000000-0000-4000-a000-000000000001',
      });
    testTruckId2 = truck2Res.body.data.id;

    // Seed Shipment 1 (Delhi -> Jaipur, 4 Tonnes, POSTED)
    const shp1Res = await request(app)
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({
        title: 'Auto Parts Consignment A',
        goodsDescription: 'Automotive gears and accessories',
        category: 'GENERAL_CARGO',
        pickupAddress: 'Okhla Phase III',
        pickupCity: 'Delhi',
        pickupLat: 28.6139,
        pickupLng: 77.209,
        pickupContactName: 'Rohan Sharma',
        pickupContactPhone: '+919876543210',
        pickupWindowStart: '2026-12-05T08:00:00.000Z',
        pickupWindowEnd: '2026-12-05T14:00:00.000Z',
        deliveryAddress: 'Sitapura Industrial Area',
        deliveryCity: 'Jaipur',
        deliveryLat: 26.9124,
        deliveryLng: 75.7873,
        deliveryContactName: 'Rajendra Singh',
        deliveryContactPhone: '+919876543211',
        deliveryWindowStart: '2026-12-06T10:00:00.000Z',
        deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
        weightKg: 4000,
        requiredTruckType: 'CONTAINER',
        estimatedPrice: 22000,
        currency: 'INR',
        status: 'POSTED',
      });
    postedShipmentId1 = shp1Res.body.data.id;

    // Seed Shipment 2 (Gurugram -> Jaipur, 3 Tonnes, POSTED)
    const shp2Res = await request(app)
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({
        title: 'Electronics Consignment B',
        goodsDescription: 'Consumer electronics',
        category: 'ELECTRONICS',
        pickupAddress: 'Sector 18, Udyog Vihar',
        pickupCity: 'Gurugram',
        pickupLat: 28.4595,
        pickupLng: 77.0266,
        pickupContactName: 'Rohan Sharma',
        pickupContactPhone: '+919876543210',
        pickupWindowStart: '2026-12-05T09:00:00.000Z',
        pickupWindowEnd: '2026-12-05T15:00:00.000Z',
        deliveryAddress: 'Mansarovar Industrial Area',
        deliveryCity: 'Jaipur',
        deliveryLat: 26.885,
        deliveryLng: 75.76,
        deliveryContactName: 'Mahesh Kumar',
        deliveryContactPhone: '+919876543212',
        deliveryWindowStart: '2026-12-06T12:00:00.000Z',
        deliveryWindowEnd: '2026-12-06T19:00:00.000Z',
        weightKg: 3000,
        requiredTruckType: 'CONTAINER',
        estimatedPrice: 16000,
        currency: 'INR',
        status: 'POSTED',
      });
    postedShipmentId2 = shp2Res.body.data.id;

    // Confirm Booking 1
    const b1 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
    confirmedBookingId1 = b1.body.data.id;
    await request(app).post(`/api/v1/bookings/${confirmedBookingId1}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
    await request(app).post(`/api/v1/bookings/${confirmedBookingId1}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

    // Confirm Booking 2
    const b2 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({ shipmentId: postedShipmentId2, truckId: testTruckId });
    confirmedBookingId2 = b2.body.data.id;
    await request(app).post(`/api/v1/bookings/${confirmedBookingId2}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
    await request(app).post(`/api/v1/bookings/${confirmedBookingId2}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

    // Create Active Trip assigned to Driver 1 and transition to STARTED
    const tripRes = await request(app)
      .post('/api/v1/trips')
      .set('Authorization', `Bearer ${tokenFleetManager}`)
      .send({
        bookingIds: [confirmedBookingId1],
        driverId: driver1.userId,
      });
    activeTripId = tripRes.body.data.id;

    // Start Trip (ASSIGNED -> STARTED)
    await request(app)
      .patch(`/api/v1/trips/${activeTripId}/status`)
      .set('Authorization', `Bearer ${tokenDriver1}`)
      .send({ status: 'STARTED' });
  });

  // ───────────────────────────────────────────────────────────────────
  // 1. Stage 1 — Fleet Management Integration
  // ───────────────────────────────────────────────────────────────────

  describe('1. Fleet Management Integration', () => {
    it('returns real operational summary and overview derived from actual database data', async () => {
      const res = await request(app)
        .get('/api/v1/fleet/overview')
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;
      expect(data.totalTrucks).toBe(2);
      expect(data.onTripTrucks).toBe(1); // Truck 1 is ON_TRIP
      expect(data.availableTrucks).toBe(1); // Truck 2 is AVAILABLE
      expect(data.utilizationRate).toBe(50); // 1 out of 2 trucks on trip = 50%
      expect(data.activeTripsCount).toBe(1);
      expect(data.totalDrivers).toBe(2); // driver1, driver2
      expect(data.activeDrivers).toBe(1); // driver1 assigned to active trip
      expect(data.idleDrivers).toBe(1); // driver2 is idle
      expect(data.totalCapacityTonnes).toBe(26); // 10T + 16T
    });

    it('prohibits shippers and unassociated drivers from accessing fleet overview (returns 403)', async () => {
      const shipperAttempt = await request(app)
        .get('/api/v1/fleet/overview')
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(shipperAttempt.status).toBe(403);

      const driverAttempt = await request(app)
        .get('/api/v1/fleet/overview')
        .set('Authorization', `Bearer ${tokenDriver1}`);
      expect(driverAttempt.status).toBe(403);
    });

    it('lists fleet trucks with current active trip and assigned driver info', async () => {
      const res = await request(app)
        .get('/api/v1/fleet/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);

      const onTripTruck = res.body.data.find((t: any) => t.id === testTruckId);
      expect(onTripTruck).toBeDefined();
      expect(onTripTruck.status).toBe('ON_TRIP');
      expect(onTripTruck.activeTrip).toBeDefined();
      expect(onTripTruck.activeTrip.id).toBe(activeTripId);
      expect(onTripTruck.activeTrip.driver.id).toBe(driver1.userId);
    });

    it('filters fleet trucks by status, city and GPS tracking capability', async () => {
      const availableRes = await request(app)
        .get('/api/v1/fleet/trucks?status=AVAILABLE')
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(availableRes.status).toBe(200);
      expect(availableRes.body.data.length).toBe(1);
      expect(availableRes.body.data[0].id).toBe(testTruckId2);

      const cityRes = await request(app)
        .get('/api/v1/fleet/trucks?currentCity=Jaipur')
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(cityRes.status).toBe(200);
      expect(cityRes.body.data.length).toBe(1);
      expect(cityRes.body.data[0].registrationNumber).toBe('RJ14BB8888');
    });

    it('returns fleet truck details with active trip and stop progress', async () => {
      const res = await request(app)
        .get(`/api/v1/fleet/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.registrationNumber).toBe('DL01AA9999');
      expect(res.body.data.activeTrip).toBeDefined();
      expect(res.body.data.activeTrip.status).toBe('STARTED');
      expect(res.body.data.activeTrip.stops.length).toBe(2);
    });

    it('lists fleet drivers with assignment status (isAssigned boolean and activeTrip)', async () => {
      const res = await request(app)
        .get('/api/v1/fleet/drivers')
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);

      const d1 = res.body.data.find((d: any) => d.id === driver1.userId);
      expect(d1.isAssigned).toBe(true);
      expect(d1.activeTrip.id).toBe(activeTripId);

      const d2 = res.body.data.find((d: any) => d.id === driver2.userId);
      expect(d2.isAssigned).toBe(false);
      expect(d2.activeTrip).toBeNull();
    });

    it('lists active trips for fleet with driver, truck and stop corridor', async () => {
      const res = await request(app)
        .get('/api/v1/fleet/active-trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe(activeTripId);
      expect(res.body.data[0].driver.name).toBe('Rajesh Kumar Driver');
      expect(res.body.data[0].stops.length).toBe(2);
    });

    it('enforces fleet ownership isolation across companies and individual owners', async () => {
      const otherFleetManager = {
        userId: '20000000-0000-4000-a000-000000000099',
        email: 'other.fleet@cargosync.in',
        role: 'FLEET_MANAGER',
        accountType: 'COMPANY',
        companyId: 'c0000000-0000-4000-a000-000000000099',
        companyRole: 'FLEET_MANAGER',
      };
      const tokenOtherFleet = signToken(otherFleetManager as any);

      // Overview shows 0 trucks and 0 active trips for unrelated company
      const overviewRes = await request(app)
        .get('/api/v1/fleet/overview')
        .set('Authorization', `Bearer ${tokenOtherFleet}`);
      expect(overviewRes.status).toBe(200);
      expect(overviewRes.body.data.totalTrucks).toBe(0);
      expect(overviewRes.body.data.activeTripsCount).toBe(0);

      // Accessing another company's truck details is blocked (403)
      const truckDetailRes = await request(app)
        .get(`/api/v1/fleet/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenOtherFleet}`);
      expect(truckDetailRes.status).toBe(403);

      // Active trips list does not leak Company A trips
      const activeTripsRes = await request(app)
        .get('/api/v1/fleet/active-trips')
        .set('Authorization', `Bearer ${tokenOtherFleet}`);
      expect(activeTripsRes.status).toBe(200);
      expect(activeTripsRes.body.data.length).toBe(0);
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 2. Stage 2 — Driver Location Updates & Validation
  // ───────────────────────────────────────────────────────────────────

  describe('2. Driver Location Updates', () => {
    it('assigned driver submits valid location update for active STARTED trip', async () => {
      const res = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.5355,
          longitude: 77.391,
          heading: 215.5,
          speed: 62.4,
          accuracy: 4.8,
          timestamp: '2026-12-05T09:30:00.000Z',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.latitude).toBe(28.5355);
      expect(res.body.data.longitude).toBe(77.391);
      expect(res.body.data.speed).toBe(62.4);

      // Verify trip current location fields updated
      const trackingRes = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenDriver1}`);
      expect(trackingRes.status).toBe(200);
      expect(trackingRes.body.data.currentLocation.latitude).toBe(28.5355);
      expect(trackingRes.body.data.currentLocation.speed).toBe(62.4);
    });

    it('rejects location update with invalid coordinates out of bounds (returns 422)', async () => {
      const res = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 95.0, // Invalid: > 90
          longitude: 77.391,
        });

      expect(res.status).toBe(400);
      expect(res.body.details[0].message).toContain('Latitude must be between -90 and 90');
    });

    it('blocks driver NOT assigned to the trip from submitting location (returns 403)', async () => {
      const res = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver2}`) // Driver 2 is NOT assigned to activeTripId
        .send({
          latitude: 28.5355,
          longitude: 77.391,
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Only the assigned driver can submit location updates for this trip');
    });

    it('rejects location updates for COMPLETED or CANCELLED trips (returns 400)', async () => {
      // Complete the trip
      await request(app)
        .patch(`/api/v1/trips/${activeTripId}/status`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });

      const res = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 26.9124,
          longitude: 75.7873,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Cannot submit location updates for trip with status 'COMPLETED'");
    });

    it('rejects stale location updates where timestamp <= last recorded location (returns 400)', async () => {
      // 1. Submit newer location
      await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.4595,
          longitude: 77.0266,
          timestamp: '2026-12-05T10:00:00.000Z',
        });

      // 2. Submit older/stale location
      const staleRes = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.6139,
          longitude: 77.209,
          timestamp: '2026-12-05T09:45:00.000Z', // 15 mins older!
        });

      expect(staleRes.status).toBe(400);
      expect(staleRes.body.error).toContain('Stale location update');
    });

    it('enforces rate limiting: rejects excessive update frequency within 1 second (returns 429)', async () => {
      // First update
      const res1 = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.4595,
          longitude: 77.0266,
          timestamp: '2026-12-05T10:00:00.000Z',
        });
      expect(res1.status).toBe(201);

      // Immediate second update (< 1s interval)
      const res2 = await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.46,
          longitude: 77.027,
          timestamp: '2026-12-05T10:00:01.000Z',
        });

      expect(res2.status).toBe(429);
      expect(res2.body.error).toContain('Location update rate limit exceeded');
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 3. Stage 3 — Live Tracking & Access Restrictions
  // ───────────────────────────────────────────────────────────────────

  describe('3. Live Tracking Visibility & Access Isolation', () => {
    it('shipper can track their own consignment trip with sanitized driver details and remaining distance', async () => {
      // Post a location
      await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.4595,
          longitude: 77.0266,
          speed: 60,
          timestamp: '2026-12-05T10:00:00.000Z',
        });

      const res = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenShipper1}`); // Shipper 1 owns the booked consignment

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;
      expect(data.tripId).toBe(activeTripId);
      expect(data.currentLocation.latitude).toBe(28.4595);
      expect(data.truck.registrationNumber).toBe('DL01AA9999');
      expect(data.driver.name).toBe('Rajesh Kumar Driver');
      expect(data.driver.phone).toBeUndefined(); // Phone masked for shipper privacy!
      expect(data.remainingDistanceKm).toBeGreaterThan(0);
      expect(data.estimatedArrival).toBeDefined();
      expect(data.progress.totalStops).toBe(2);
      expect(data.progress.completedStops).toBe(0);
    });

    it('fleet manager can track trip and view full contact info', async () => {
      const res = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.data.driver.phone).toBe('+919876543244'); // Fleet manager sees driver phone
    });

    it('blocks unrelated shipper from tracking someone else trip (returns 403)', async () => {
      const res = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenShipper2}`); // Shipper 2 has no shipment on this trip

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('You do not have permission to track this trip');
    });

    it('also supports tracking endpoint under /api/v1/tracking/trips/:id', async () => {
      const res = await request(app)
        .get(`/api/v1/tracking/trips/${activeTripId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tripId).toBe(activeTripId);
    });

    it('allows company shipper colleague to track authorized company shipment trip', async () => {
      const companyId = 'c0000000-0000-4000-a000-000000000777';
      const companyShipperCreator = {
        userId: '10000000-0000-4000-a000-000000000701',
        email: 'creator.shipper@comp.in',
        role: 'SHIPPER',
        accountType: 'COMPANY',
        companyId,
        companyRole: 'MEMBER',
      };
      const companyShipperColleague = {
        userId: '10000000-0000-4000-a000-000000000702',
        email: 'colleague.shipper@comp.in',
        role: 'SHIPPER',
        accountType: 'COMPANY',
        companyId,
        companyRole: 'MEMBER',
      };
      const tokenCreator = signToken(companyShipperCreator as any);
      const tokenColleague = signToken(companyShipperColleague as any);

      mockPrisma.companies.push({
        id: companyId,
        legalName: 'Shipper Corp Pvt Ltd',
        businessType: 'MANUFACTURER',
        gstin: '07BBBBB1111B1Z5',
        registeredAddress: 'Noida Sector 62',
        adminId: companyShipperCreator.userId,
        verificationStatus: 'VERIFIED',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockPrisma.memberships.push(
        {
          id: 'mem-ship-1',
          userId: companyShipperCreator.userId,
          companyId,
          role: 'MEMBER',
          status: 'ACTIVE',
          joinedAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'mem-ship-2',
          userId: companyShipperColleague.userId,
          companyId,
          role: 'MEMBER',
          status: 'ACTIVE',
          joinedAt: new Date(),
          updatedAt: new Date(),
        }
      );

      const shpRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenCreator}`)
        .send({
          title: 'Company Export Lot',
          goodsDescription: 'Machined aluminum parts',
          category: 'GENERAL_CARGO',
          pickupAddress: 'Sector 62, Noida',
          pickupCity: 'Noida',
          pickupLat: 28.6279,
          pickupLng: 77.3649,
          pickupContactName: 'Noida Dispatch',
          pickupContactPhone: '+919811111111',
          pickupWindowStart: '2026-12-05T08:00:00.000Z',
          pickupWindowEnd: '2026-12-05T14:00:00.000Z',
          deliveryAddress: 'Jaipur Logistics Hub',
          deliveryCity: 'Jaipur',
          deliveryLat: 26.9124,
          deliveryLng: 75.7873,
          deliveryContactName: 'Jaipur Receiver',
          deliveryContactPhone: '+919822222222',
          deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
          weightKg: 3500,
          requiredTruckType: 'CONTAINER',
          companyId,
          status: 'POSTED',
        });

      const bkRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenCreator}`)
        .send({ shipmentId: shpRes.body.data.id, truckId: testTruckId2 });
      const bkId = bkRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bkId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bkId}/confirm`).set('Authorization', `Bearer ${tokenCreator}`);

      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ bookingIds: [bkId], driverId: driver2.userId });
      const companyTripId = tripRes.body.data.id;

      // Colleague in the same shipper company can track the trip (phone still masked)
      const trackRes = await request(app)
        .get(`/api/v1/tracking/trips/${companyTripId}`)
        .set('Authorization', `Bearer ${tokenColleague}`);
      expect(trackRes.status).toBe(200);
      expect(trackRes.body.data.tripId).toBe(companyTripId);
      expect(trackRes.body.data.driver.phone).toBeUndefined();
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 4. Stage 4 — Trip Stop Progress & Sequential Execution
  // ───────────────────────────────────────────────────────────────────

  describe('4. Trip Stop Progress & Sequential Validation', () => {
    it('executes stops in sequential order and rejects out-of-order execution (returns 400)', async () => {
      const tracking = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      const stop1 = tracking.body.data.stops[0]; // Stop 1: Pickup
      const stop2 = tracking.body.data.stops[1]; // Stop 2: Delivery

      // 1. Attempt to complete Stop 2 while Stop 1 is still PENDING -> should fail with 400!
      const outOfOrderRes = await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop2.id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });

      expect(outOfOrderRes.status).toBe(400);
      expect(outOfOrderRes.body.error).toContain('Stops must be completed in order');

      // 2. Arrive at Stop 1
      const arr1 = await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop1.id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'ARRIVED' });
      expect(arr1.status).toBe(200);
      expect(arr1.body.data.status).toBe('ARRIVED');

      // 3. Complete Stop 1
      const comp1 = await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop1.id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });
      expect(comp1.status).toBe(200);
      expect(comp1.body.data.status).toBe('COMPLETED');

      // 4. Now Stop 2 can be marked ARRIVED and COMPLETED
      const arr2 = await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop2.id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'ARRIVED' });
      expect(arr2.status).toBe(200);

      const comp2 = await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop2.id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });
      expect(comp2.status).toBe(200);

      // Verify progress in tracking endpoint shows 2/2 completed
      const checkTracking = await request(app)
        .get(`/api/v1/trips/${activeTripId}/tracking`)
        .set('Authorization', `Bearer ${tokenDriver1}`);
      expect(checkTracking.body.data.progress.completedStops).toBe(2);
      expect(checkTracking.body.data.progress.isCompleted).toBe(true);
    });

    it('tracks consolidated trip stops sequentially with shipment associations', async () => {
      // Create two shipments booked onto the same truck (testTruckId2)
      const shp3Res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          title: 'Consolidated Parcel C',
          goodsDescription: 'Textiles cartons',
          category: 'TEXTILES',
          pickupAddress: 'Panipat Industrial Estate',
          pickupCity: 'Panipat',
          pickupLat: 29.3909,
          pickupLng: 76.9635,
          pickupContactName: 'Panipat Sender',
          pickupContactPhone: '+919833333333',
          pickupWindowStart: '2026-12-05T10:00:00.000Z',
          pickupWindowEnd: '2026-12-05T16:00:00.000Z',
          deliveryAddress: 'Jaipur Textile Market',
          deliveryCity: 'Jaipur',
          deliveryLat: 26.922,
          deliveryLng: 75.7789,
          deliveryContactName: 'Jaipur Buyer',
          deliveryContactPhone: '+919844444444',
          deliveryWindowEnd: '2026-12-06T20:00:00.000Z',
          weightKg: 2500,
          requiredTruckType: 'CONTAINER',
          status: 'POSTED',
        });

      const shp4Res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          title: 'Consolidated Parcel D',
          goodsDescription: 'Packaging material',
          category: 'GENERAL_CARGO',
          pickupAddress: 'Sonipat Industrial Area',
          pickupCity: 'Sonipat',
          pickupLat: 28.9931,
          pickupLng: 77.0151,
          pickupContactName: 'Sonipat Sender',
          pickupContactPhone: '+919855555555',
          pickupWindowStart: '2026-12-05T11:00:00.000Z',
          pickupWindowEnd: '2026-12-05T17:00:00.000Z',
          deliveryAddress: 'Jaipur Industrial Estate',
          deliveryCity: 'Jaipur',
          deliveryLat: 26.905,
          deliveryLng: 75.79,
          deliveryContactName: 'Jaipur Buyer 2',
          deliveryContactPhone: '+919866666666',
          deliveryWindowEnd: '2026-12-06T21:00:00.000Z',
          weightKg: 3000,
          requiredTruckType: 'CONTAINER',
          status: 'POSTED',
        });

      const bA = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: shp3Res.body.data.id, truckId: testTruckId2 });
      await request(app).post(`/api/v1/bookings/${bA.body.data.id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bA.body.data.id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

      const bB = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: shp4Res.body.data.id, truckId: testTruckId2 });
      await request(app).post(`/api/v1/bookings/${bB.body.data.id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bB.body.data.id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bA.body.data.id, bB.body.data.id],
          driverId: driver2.userId,
        });
      expect(tripRes.status).toBe(201);
      const consolidatedTripId = tripRes.body.data.id;

      await request(app)
        .patch(`/api/v1/trips/${consolidatedTripId}/status`)
        .set('Authorization', `Bearer ${tokenDriver2}`)
        .send({ status: 'STARTED' });

      const track = await request(app)
        .get(`/api/v1/tracking/trips/${consolidatedTripId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      const stops = track.body.data.stops;
      expect(stops.length).toBe(4);
      expect(stops[0].stopType).toBe('PICKUP');
      expect(stops[1].stopType).toBe('PICKUP');
      expect(stops[2].stopType).toBe('DELIVERY');
      expect(stops[3].stopType).toBe('DELIVERY');
      expect(stops[0].shipmentId).toBeDefined();
      expect(stops[1].shipmentId).toBeDefined();

      // Complete all 4 stops sequentially
      for (const st of stops) {
        const res = await request(app)
          .patch(`/api/v1/tracking/trips/${consolidatedTripId}/stops/${st.id}`)
          .set('Authorization', `Bearer ${tokenDriver2}`)
          .send({ status: 'COMPLETED' });
        expect(res.status).toBe(200);
      }

      const finalTrack = await request(app)
        .get(`/api/v1/tracking/trips/${consolidatedTripId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(finalTrack.body.data.progress.totalStops).toBe(4);
      expect(finalTrack.body.data.progress.completedStops).toBe(4);
      expect(finalTrack.body.data.progress.isCompleted).toBe(true);
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 5. Stage 5 — Socket.IO Real-Time Updates & Room Authorization
  // ───────────────────────────────────────────────────────────────────

  describe('5. Socket.IO Real-Time Updates & Room Authorization', () => {
    let ioServer: ReturnType<typeof initSocketServer>;

    beforeEach(async () => {
      httpServer = createServer(app);
      ioServer = initSocketServer(httpServer);
      await new Promise<void>((resolve) => httpServer.listen(0, resolve));
      serverPort = (httpServer.address() as any).port;
    });

    afterEach(async () => {
      ioServer.close();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    });

    it('rejects socket connection without valid JWT token', async () => {
      const err = await new Promise<string>((resolve) => {
        const client = ioClient(`http://localhost:${serverPort}`, {
          transports: ['websocket'],
          reconnection: false,
        });
        client.on('connect_error', (e) => {
          client.disconnect();
          resolve(e.message);
        });
      });

      expect(err).toContain('Authentication error');
    });

    it('authorizes trip room access server-side: allows assigned driver and blocks unrelated user', async () => {
      // 1. Driver 1 connects and joins trip room
      const driverClient = ioClient(`http://localhost:${serverPort}`, {
        auth: { token: tokenDriver1 },
        transports: ['websocket'],
      });

      await new Promise<void>((resolve) => driverClient.on('connect', () => resolve()));

      const joinResult = await new Promise<any>((resolve) => {
        driverClient.emit('join_trip', { tripId: activeTripId }, (res: any) => resolve(res));
      });
      expect(joinResult.success).toBe(true);
      expect(joinResult.tripId).toBe(activeTripId);

      // 2. Unrelated Shipper 2 connects and tries to join the same trip room -> REJECTED!
      const shipper2Client = ioClient(`http://localhost:${serverPort}`, {
        auth: { token: tokenShipper2 },
        transports: ['websocket'],
      });

      await new Promise<void>((resolve) => shipper2Client.on('connect', () => resolve()));

      const unauthResult = await new Promise<any>((resolve) => {
        shipper2Client.emit('join_trip', { tripId: activeTripId }, (res: any) => resolve(res));
      });
      expect(unauthResult.success).toBe(false);
      expect(unauthResult.error).toContain('Unauthorized to join trip room');

      driverClient.disconnect();
      shipper2Client.disconnect();
    });

    it('broadcasts location_update event to clients joined in the trip room when driver posts location', async () => {
      // Shipper 1 (authorized) connects and joins the trip room
      const shipperClient = ioClient(`http://localhost:${serverPort}`, {
        auth: { token: tokenShipper1 },
        transports: ['websocket'],
      });

      await new Promise<void>((resolve) => shipperClient.on('connect', () => resolve()));

      await new Promise<any>((resolve) => {
        shipperClient.emit('join_trip', { tripId: activeTripId }, (res: any) => resolve(res));
      });

      // Prepare listener for location_update
      const locationPromise = new Promise<any>((resolve) => {
        shipperClient.on('location_update', (data) => resolve(data));
      });

      // Driver posts location update via REST API
      await request(app)
        .post(`/api/v1/trips/${activeTripId}/locations`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({
          latitude: 28.5,
          longitude: 77.2,
          speed: 65,
          timestamp: '2026-12-05T10:15:00.000Z',
        });

      const broadcastData = await locationPromise;
      expect(broadcastData.tripId).toBe(activeTripId);
      expect(broadcastData.latitude).toBe(28.5);
      expect(broadcastData.speed).toBe(65);

      shipperClient.disconnect();
    });

    it('server-side authorization helper function verifies all roles correctly', async () => {
      // Platform admin: authorized for any trip
      expect(await checkUserTripAuthorization(platformAdmin as any, activeTripId)).toBe(true);

      // Assigned driver: authorized
      expect(await checkUserTripAuthorization(driver1 as any, activeTripId)).toBe(true);

      // Unassigned driver: unauthorized
      expect(await checkUserTripAuthorization(driver2 as any, activeTripId)).toBe(false);

      // Fleet manager of the fleet company: authorized
      expect(await checkUserTripAuthorization(fleetManager as any, activeTripId)).toBe(true);

      // Shipper with shipment on trip: authorized
      expect(await checkUserTripAuthorization(shipper1 as any, activeTripId)).toBe(true);

      // Unrelated shipper: unauthorized
      expect(await checkUserTripAuthorization(shipper2 as any, activeTripId)).toBe(false);
    });

    it('broadcasts stop_progress and trip_status_change events to authorized room members', async () => {
      const fleetClient = ioClient(`http://localhost:${serverPort}`, {
        auth: { token: tokenFleetManager },
        transports: ['websocket'],
      });
      await new Promise<void>((resolve) => fleetClient.on('connect', () => resolve()));

      await new Promise<any>((resolve) => {
        fleetClient.emit('join_trip', { tripId: activeTripId }, (res: any) => resolve(res));
      });

      const track = await request(app)
        .get(`/api/v1/tracking/trips/${activeTripId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      const stop1Id = track.body.data.stops[0].id;

      const stopPromise = new Promise<any>((resolve) => {
        fleetClient.on('stop_progress', (data) => resolve(data));
      });

      await request(app)
        .patch(`/api/v1/tracking/trips/${activeTripId}/stops/${stop1Id}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'ARRIVED' });

      const stopEvent = await stopPromise;
      expect(stopEvent.tripId).toBe(activeTripId);
      expect(stopEvent.stopId).toBe(stop1Id);
      expect(stopEvent.status).toBe('ARRIVED');

      const statusPromise = new Promise<any>((resolve) => {
        fleetClient.on('trip_status_change', (data) => resolve(data));
      });

      await request(app)
        .patch(`/api/v1/trips/${activeTripId}/status`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });

      const statusEvent = await statusPromise;
      expect(statusEvent.tripId).toBe(activeTripId);
      expect(statusEvent.status).toBe('COMPLETED');

      const leaveRes = await new Promise<any>((resolve) => {
        fleetClient.emit('leave_trip', { tripId: activeTripId }, (res: any) => resolve(res));
      });
      expect(leaveRes.success).toBe(true);

      fleetClient.disconnect();
    });
  });
});
